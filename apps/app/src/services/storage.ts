import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { open, save } from "@tauri-apps/plugin-dialog";
import { BaseDirectory, exists, mkdir, readDir, readTextFile, remove, rename, stat, writeTextFile } from "@tauri-apps/plugin-fs";
import { parseChordPro } from "@tabforge/core/chordpro";
import { t } from "@tabforge/core/i18n";
import type { FileRef, SongRecord } from "@tabforge/core/types";

const MOBILE_LIBRARY_ROOT = "songs";
const MOBILE_URI_PREFIX = "appdata://";
const MOBILE_SANDBOX_ROOT = `${MOBILE_URI_PREFIX}${MOBILE_LIBRARY_ROOT}`;
const LIBRARY_ROOT_KEY = "guitar-score.library-root";
const LIBRARY_NAME_KEY = "guitar-score.library-name";
/** iCloud keeps downloading placeholders after a scan; look again shortly while any are pending. */
const DOWNLOAD_RECHECK_MS = 5000;
/** Mobile folders have no file watcher; rescan this often while the app is in the foreground. */
const MOBILE_RESCAN_MS = 30000;
let mobileRuntimePromise: Promise<boolean> | undefined;

export interface LibraryStorage {
  /** Desktop: picks any folder. Mobile: binds a folder (iCloud Drive, Files, SAF provider) as the songbook. */
  chooseLibraryRoot(): Promise<string | null>;
  /** Mobile: goes back to the in-app library; the bound folder is left untouched. */
  unbindFolder(): Promise<void>;
  /** Display name of the bound folder; null for the in-app library or no folder. */
  libraryName(): string | null;
  /** Songs in the in-app library (mobile sandbox), used to offer copying them into a newly bound folder. */
  scanDeviceLibrary(): Promise<SongRecord[]>;
  scanLibrary(root?: string): Promise<SongRecord[]>;
  readSong(fileRef: FileRef): Promise<{ source: string; hash: string }>;
  writeSongAtomic(fileRef: FileRef, source: string, expectedHash?: string): Promise<string>;
  createSong(source: string, title: string): Promise<SongRecord>;
  /** Writes `source` into the current library as a new file named after its title. */
  importSource(source: string): Promise<SongRecord>;
  importSongs(): Promise<SongRecord[]>;
  exportSong(song: SongRecord): Promise<void>;
  /** Re-reads one file; null when it no longer exists. */
  readSongFile(fileRef: FileRef): Promise<SongRecord | null>;
  /** Watches the library folder for changes from other apps or sync tools; returns a stop function. */
  watchLibrary(onChange: (paths: string[]) => void): Promise<() => void>;
  /** Saves `source` as a new file next to `original`, leaving the original untouched. */
  createConflictCopy(original: FileRef, source: string, label: string): Promise<SongRecord>;
  deleteSong(fileRef: FileRef): Promise<void>;
  /** Whether new songs have somewhere to go (desktop needs a folder; mobile always has one). */
  hasLibrary(): Promise<boolean>;
  /** Files the OS handed over ("Open with", double-click) since the last call, already read. */
  takeOpenedFiles(): Promise<SongRecord[]>;
  /** Calls `onOpened` whenever the OS hands over more files; returns a stop function. */
  onFilesOpened(onOpened: () => void): Promise<() => void>;
}

interface NativeSongFile {
  path: string;
  display_name: string;
  source: string;
  hash: string;
  modified_at: number;
}

/** A song as the library-folder plugin reports it (Android SAF documents, iOS opened files). */
interface PluginSongFile {
  uri: string;
  displayName: string;
  source: string;
  hash: string;
  modifiedAt: number;
}

interface PluginFolder {
  root: string | null;
  name?: string;
}

type Library =
  | { kind: "desktop"; root: string | null }
  | { kind: "sandbox" }
  | { kind: "ios" | "android"; root: string };

function nativeToRecord(file: NativeSongFile): SongRecord {
  const document = parseChordPro(file.source);
  return {
    id: document.metadata.appId || file.hash,
    fileRef: { scheme: "path", uri: file.path, displayName: file.display_name },
    document,
    modifiedAt: file.modified_at,
    lastOpenedAt: 0,
    favorite: false,
    contentHash: file.hash,
    baseSource: file.source,
  };
}

function pluginToRecord(file: PluginSongFile): SongRecord {
  const document = parseChordPro(file.source);
  return {
    id: document.metadata.appId || file.hash,
    fileRef: { ...fileRefForUri(file.uri), displayName: file.displayName },
    document,
    modifiedAt: file.modifiedAt,
    lastOpenedAt: 0,
    favorite: false,
    contentHash: file.hash,
    baseSource: file.source,
  };
}

function plugin<T>(command: string, args?: Record<string, unknown>) {
  return invoke<T>(`plugin:library-folder|${command}`, args);
}

/** Files only the native plugin can open: Android documents and files iOS handed over from other apps. */
function isPluginRef(fileRef: FileRef) {
  return fileRef.scheme === "content" || fileRef.scheme === "file";
}

/** The `FileRef` for a URI or path reported by a watcher, a scan or the OS. */
export function fileRefForUri(uri: string): FileRef {
  const scheme: FileRef["scheme"] = uri.startsWith("content://") ? "content"
    : uri.startsWith("file://") ? "file"
    : uri.startsWith(MOBILE_URI_PREFIX) ? "appdata"
    : "path";
  // SAF document ids are percent-encoded ("primary%3ASongs%2F夜車.cho"); the name is the last segment.
  let decoded = uri;
  try { decoded = decodeURIComponent(uri); } catch { /* keep as is */ }
  const displayName = decoded.split(/[\\/:]/).filter(Boolean).pop() || "song.cho";
  return { scheme, uri, displayName };
}

/** Which library the stored root points at; mobile roots tell their platform by shape. */
export function libraryFor(root: string | null, mobile: boolean): Library {
  if (!mobile) return { kind: "desktop", root };
  if (root?.startsWith("content://")) return { kind: "android", root };
  if (root && !root.startsWith(MOBILE_URI_PREFIX)) return { kind: "ios", root };
  return { kind: "sandbox" };
}

export async function isMobileRuntime() {
  mobileRuntimePromise ??= invoke<string>("runtime_platform").then((platform) => platform === "mobile");
  return mobileRuntimePromise;
}

async function hashSource(source: string) {
  const bytes = new TextEncoder().encode(source);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

export function ensureStableAppId(source: string) {
  if (/^\{x-app-id:\s*[^}]+}/im.test(source)) return source;
  return `{x-app-id: ${crypto.randomUUID()}}\n${source}`;
}

export function sanitizeSongFilename(title: string) {
  const safe = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").replace(/[. ]+$/g, "").trim();
  return `${(safe || t("song.untitled")).slice(0, 80)}.cho`;
}

function mobileRelativePath(fileRef: FileRef) {
  if (fileRef.scheme !== "appdata" || !fileRef.uri.startsWith(MOBILE_URI_PREFIX)) throw new Error("NOT_IN_SANDBOX");
  return fileRef.uri.slice(MOBILE_URI_PREFIX.length);
}

async function mobileRecord(relativePath: string, source: string, modifiedAt = Date.now()): Promise<SongRecord> {
  const document = parseChordPro(source);
  return {
    id: document.metadata.appId || await hashSource(source),
    fileRef: { scheme: "appdata", uri: `${MOBILE_URI_PREFIX}${relativePath}`, displayName: relativePath.split("/").pop() || "song.cho" },
    document,
    modifiedAt,
    lastOpenedAt: 0,
    favorite: false,
    contentHash: await hashSource(source),
    baseSource: source,
  };
}

async function ensureMobileLibrary() {
  if (!await exists(MOBILE_LIBRARY_ROOT, { baseDir: BaseDirectory.AppData })) {
    await mkdir(MOBILE_LIBRARY_ROOT, { baseDir: BaseDirectory.AppData, recursive: true });
  }
}

async function uniqueMobilePath(title: string) {
  await ensureMobileLibrary();
  const filename = sanitizeSongFilename(title);
  const extensionAt = filename.lastIndexOf(".");
  const base = filename.slice(0, extensionAt);
  const extension = filename.slice(extensionAt);
  let relativePath = `${MOBILE_LIBRARY_ROOT}/${filename}`;
  let suffix = 2;
  while (await exists(relativePath, { baseDir: BaseDirectory.AppData })) relativePath = `${MOBILE_LIBRARY_ROOT}/${base} ${suffix++}${extension}`;
  return relativePath;
}

async function writeMobileSong(fileRef: FileRef, source: string, expectedHash?: string) {
  const relativePath = mobileRelativePath(fileRef);
  if (expectedHash && await exists(relativePath, { baseDir: BaseDirectory.AppData })) {
    const current = await readTextFile(relativePath, { baseDir: BaseDirectory.AppData });
    if (await hashSource(current) !== expectedHash) throw new Error("FILE_CONFLICT");
  }
  const tempPath = `${relativePath}.${crypto.randomUUID()}.tmp`;
  await writeTextFile(tempPath, source, { baseDir: BaseDirectory.AppData });
  await rename(tempPath, relativePath, { oldPathBaseDir: BaseDirectory.AppData, newPathBaseDir: BaseDirectory.AppData });
  return hashSource(source);
}

async function scanSandbox() {
  await ensureMobileLibrary();
  const entries = await readDir(MOBILE_LIBRARY_ROOT, { baseDir: BaseDirectory.AppData });
  const songs = await Promise.all(entries.filter((entry) => entry.isFile && /\.(cho|chordpro|crd|txt)$/i.test(entry.name)).map(async (entry) => {
    const relativePath = `${MOBILE_LIBRARY_ROOT}/${entry.name}`;
    const [source, info] = await Promise.all([
      readTextFile(relativePath, { baseDir: BaseDirectory.AppData }),
      stat(relativePath, { baseDir: BaseDirectory.AppData }),
    ]);
    return mobileRecord(relativePath, source, info.mtime?.getTime() ?? 0);
  }));
  return songs.sort((a, b) => b.modifiedAt - a.modifiedAt);
}

function stemOf(displayName: string) {
  return displayName.replace(/\.[^.]+$/, "");
}

class TauriLibraryStorage implements LibraryStorage {
  /** Hash per file from the last mobile folder scan; the polling watcher diffs against it. */
  private snapshot: Map<string, string> | null = null;
  private pendingDownloads = 0;

  private async library() {
    return libraryFor(localStorage.getItem(LIBRARY_ROOT_KEY), await isMobileRuntime());
  }

  /** Re-opens the bound folder (iOS: security-scoped bookmark; Android: persisted tree grant). */
  private async restoreFolder(library: Extract<Library, { root: string }>) {
    const restored = await plugin<PluginFolder>("restore_folder");
    if (!restored.root) {
      this.setRoot(MOBILE_SANDBOX_ROOT, null);
      throw new Error("FOLDER_LOST");
    }
    // An iOS folder can move (app container paths change across updates); keep the current path.
    if (restored.root !== library.root) this.setRoot(restored.root, restored.name ?? this.libraryName());
    return restored.root;
  }

  private setRoot(root: string, name: string | null) {
    localStorage.setItem(LIBRARY_ROOT_KEY, root);
    if (name) localStorage.setItem(LIBRARY_NAME_KEY, name);
    else localStorage.removeItem(LIBRARY_NAME_KEY);
    this.snapshot = null;
  }

  async chooseLibraryRoot() {
    if (await isMobileRuntime()) {
      const picked = await plugin<PluginFolder>("pick_folder");
      if (!picked.root) return null;
      this.setRoot(picked.root, picked.name || null);
      return picked.root;
    }
    const selected = await open({ directory: true, multiple: false, title: t("dialog.chooseFolder") });
    if (!selected) return null;
    this.setRoot(selected, null);
    return selected;
  }

  async unbindFolder() {
    await plugin("clear_folder");
    await ensureMobileLibrary();
    this.setRoot(MOBILE_SANDBOX_ROOT, null);
  }

  libraryName() {
    return localStorage.getItem(LIBRARY_NAME_KEY);
  }

  async scanDeviceLibrary() {
    return await isMobileRuntime() ? scanSandbox() : [];
  }

  async scanLibrary(root?: string) {
    const library = await this.library();
    switch (library.kind) {
      case "desktop": {
        const target = root ?? library.root;
        if (!target) return [];
        return (await invoke<NativeSongFile[]>("scan_library", { root: target })).map(nativeToRecord);
      }
      case "sandbox":
        return scanSandbox();
      case "ios": {
        const folder = await this.restoreFolder(library);
        this.pendingDownloads = (await plugin<{ pending: number }>("prepare_folder", { root: folder })).pending;
        const songs = (await invoke<NativeSongFile[]>("scan_library", { root: folder })).map(nativeToRecord);
        this.snapshot = new Map(songs.map((song) => [song.fileRef.uri, song.contentHash ?? ""]));
        return songs;
      }
      case "android": {
        const folder = await this.restoreFolder(library);
        const { songs: files } = await plugin<{ songs: PluginSongFile[] }>("list_songs", { root: folder });
        const songs = files.map(pluginToRecord).sort((a, b) => b.modifiedAt - a.modifiedAt);
        this.snapshot = new Map(songs.map((song) => [song.fileRef.uri, song.contentHash ?? ""]));
        return songs;
      }
    }
  }

  async readSong(fileRef: FileRef) {
    if (fileRef.scheme === "appdata") {
      const source = await readTextFile(mobileRelativePath(fileRef), { baseDir: BaseDirectory.AppData });
      return { source, hash: await hashSource(source) };
    }
    if (isPluginRef(fileRef)) {
      const file = await plugin<PluginSongFile>("read_text", { uri: fileRef.uri });
      return { source: file.source, hash: file.hash };
    }
    return invoke<{ source: string; hash: string }>("read_song", { path: fileRef.uri });
  }

  async writeSongAtomic(fileRef: FileRef, source: string, expectedHash?: string) {
    if (fileRef.scheme === "appdata") return writeMobileSong(fileRef, source, expectedHash);
    if (isPluginRef(fileRef)) return (await plugin<{ hash: string }>("write_text", { uri: fileRef.uri, source, expectedHash })).hash;
    return invoke<string>("write_song_atomic", { path: fileRef.uri, source, expectedHash });
  }

  async createSong(source: string, title: string): Promise<SongRecord> {
    const library = await this.library();
    switch (library.kind) {
      case "sandbox": {
        const stableSource = ensureStableAppId(source);
        const relativePath = await uniqueMobilePath(title);
        await writeTextFile(relativePath, stableSource, { baseDir: BaseDirectory.AppData });
        return mobileRecord(relativePath, stableSource);
      }
      case "android":
        return pluginToRecord(await plugin<PluginSongFile>("create_song", { root: library.root, title, source: ensureStableAppId(source) }));
      case "ios":
      case "desktop":
        if (!library.root) throw new Error("NO_LIBRARY");
        return nativeToRecord(await invoke<NativeSongFile>("create_song_file", { root: library.root, source, title }));
    }
  }

  async importSource(source: string) {
    const stable = ensureStableAppId(source);
    return this.createSong(stable, parseChordPro(stable).metadata.title);
  }

  async importSongs() {
    const selected = await open({ multiple: true, directory: false, filters: [{ name: t("dialog.chordproFiles"), extensions: ["cho", "chordpro", "crd", "txt"] }] });
    if (!selected) return [];
    const paths = Array.isArray(selected) ? selected.map(String) : [String(selected)];
    if (await isMobileRuntime()) {
      const imported: SongRecord[] = [];
      for (const uri of paths) imported.push(await this.importSource(await readTextFile(uri)));
      return imported;
    }
    return (await invoke<NativeSongFile[]>("read_song_files", { paths })).map(nativeToRecord);
  }

  async exportSong(song: SongRecord) {
    const path = await save({ defaultPath: song.fileRef.displayName, filters: [{ name: t("dialog.chordproFiles"), extensions: ["cho"] }] });
    if (!path) return;
    if (await isMobileRuntime()) await writeTextFile(String(path), song.document.source);
    else await invoke("write_song_atomic", { path: String(path), source: song.document.source, expectedHash: null });
  }

  async readSongFile(fileRef: FileRef) {
    if (fileRef.scheme === "appdata") {
      const relativePath = mobileRelativePath(fileRef);
      if (!await exists(relativePath, { baseDir: BaseDirectory.AppData })) return null;
      return mobileRecord(relativePath, await readTextFile(relativePath, { baseDir: BaseDirectory.AppData }));
    }
    if (isPluginRef(fileRef)) {
      try { return pluginToRecord(await plugin<PluginSongFile>("read_text", { uri: fileRef.uri })); }
      catch { return null; }
    }
    const [file] = await invoke<NativeSongFile[]>("read_song_files", { paths: [fileRef.uri] });
    return file ? nativeToRecord(file) : null;
  }

  async watchLibrary(onChange: (paths: string[]) => void) {
    const library = await this.library();
    if (library.kind === "sandbox") return () => {}; // Only the app itself changes the sandbox.
    if (library.kind === "desktop") {
      if (!library.root) return () => {};
      const unlisten = await listen<{ paths: string[] }>("library-changed", (event) => onChange(event.payload.paths));
      await invoke("watch_library", { root: library.root });
      return () => { unlisten(); void invoke("unwatch_library"); };
    }
    return this.pollFolder(onChange);
  }

  /**
   * Mobile folders (iCloud, SAF providers) have no change notifications we can rely on, so rescan
   * when the app comes back to the foreground and periodically while it stays there.
   */
  private pollFolder(onChange: (paths: string[]) => void) {
    let running = false;
    let stopped = false;
    let recheck = 0;
    const check = async () => {
      if (stopped || running || document.visibilityState !== "visible") return;
      running = true;
      try {
        const before = this.snapshot;
        await this.scanLibrary();
        const after = this.snapshot ?? new Map<string, string>();
        if (before) {
          const changed = [...after].filter(([uri, hash]) => before.get(uri) !== hash).map(([uri]) => uri);
          const removed = [...before.keys()].filter((uri) => !after.has(uri));
          if (changed.length || removed.length) onChange([...changed, ...removed]);
        }
        window.clearTimeout(recheck);
        if (this.pendingDownloads > 0) recheck = window.setTimeout(() => void check(), DOWNLOAD_RECHECK_MS);
      } catch { /* folder briefly unavailable; try again next time */ }
      finally { running = false; }
    };
    const onVisible = () => void check();
    document.addEventListener("visibilitychange", onVisible);
    const interval = window.setInterval(onVisible, MOBILE_RESCAN_MS);
    // Take a baseline right away if the initial scan has not.
    if (!this.snapshot) void check();
    return Promise.resolve(() => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(interval);
      window.clearTimeout(recheck);
    });
  }

  async createConflictCopy(original: FileRef, source: string, label: string) {
    // Same name format as the desktop command, whatever the UI language, so every device writes alike.
    const title = `${stemOf(original.displayName)}（衝突副本 ${label}）`;
    if (original.scheme === "appdata") {
      const relativePath = await uniqueMobilePath(title);
      await writeTextFile(relativePath, source, { baseDir: BaseDirectory.AppData });
      return mobileRecord(relativePath, source);
    }
    if (original.scheme === "path") return nativeToRecord(await invoke<NativeSongFile>("create_conflict_copy", { original: original.uri, source, label }));
    const library = await this.library();
    if (original.scheme === "content" && library.kind === "android") {
      return pluginToRecord(await plugin<PluginSongFile>("create_song", { root: library.root, title, source, sibling: original.uri }));
    }
    // A file opened from another app has no folder of ours around it: keep the copy in the library.
    return this.createSong(source, title);
  }

  async deleteSong(fileRef: FileRef) {
    if (fileRef.scheme === "appdata") await remove(mobileRelativePath(fileRef), { baseDir: BaseDirectory.AppData });
    else if (fileRef.scheme === "path") await invoke("delete_song_file", { path: fileRef.uri });
    else if (fileRef.scheme === "content") await plugin("delete_song", { uri: fileRef.uri });
    else if (fileRef.scheme === "file") throw new Error("OPENED_FILE");
  }

  async hasLibrary() {
    const library = await this.library();
    return library.kind !== "desktop" || Boolean(library.root);
  }

  async takeOpenedFiles() {
    const targets = await invoke<string[]>("take_opened_files");
    const opened: SongRecord[] = [];
    for (const target of targets) {
      const record = await this.readSongFile(fileRefForUri(target)).catch(() => null);
      if (record) opened.push(record);
    }
    return opened;
  }

  async onFilesOpened(onOpened: () => void) {
    return listen("song-opened", () => onOpened());
  }
}

class BrowserLibraryStorage implements LibraryStorage {
  async chooseLibraryRoot() {
    localStorage.setItem("guitar-score.library-root", "browser://local-library");
    return "browser://local-library";
  }
  async unbindFolder() {}
  libraryName() { return null; }
  async scanDeviceLibrary() { return []; }
  async scanLibrary() { return []; }
  async readSong(fileRef: FileRef) {
    const source = localStorage.getItem(`guitar-score.file.${fileRef.uri}`) ?? "";
    return { source, hash: String(source.length) };
  }
  async writeSongAtomic(fileRef: FileRef, source: string) {
    localStorage.setItem(`guitar-score.file.${fileRef.uri}`, source);
    return String(source.length);
  }
  async createSong(source: string, title: string): Promise<SongRecord> {
    const document = parseChordPro(source);
    return { id: document.metadata.appId, fileRef: { scheme: "memory", uri: document.metadata.appId, displayName: `${title}.cho` }, document, modifiedAt: Date.now(), lastOpenedAt: Date.now(), favorite: false };
  }
  async importSource(source: string) {
    const stable = ensureStableAppId(source);
    return this.createSong(stable, parseChordPro(stable).metadata.title);
  }
  async importSongs() { return []; }
  async exportSong(song: SongRecord) {
    const blob = new Blob([song.document.source], { type: "text/plain;charset=utf-8" });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = song.fileRef.displayName;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  }
  async readSongFile() { return null; }
  async watchLibrary() { return () => {}; }
  async createConflictCopy(original: FileRef, source: string, label: string): Promise<SongRecord> {
    const document = parseChordPro(source);
    const displayName = `${original.displayName.replace(/\.[^.]+$/, "")}（衝突副本 ${label}）.cho`;
    return { id: document.metadata.appId, fileRef: { scheme: "memory", uri: document.metadata.appId, displayName }, document, modifiedAt: Date.now(), lastOpenedAt: Date.now(), favorite: false, baseSource: source };
  }
  async deleteSong(fileRef: FileRef) { localStorage.removeItem(`guitar-score.file.${fileRef.uri}`); }
  async hasLibrary() { return true; }
  async takeOpenedFiles() { return []; }
  async onFilesOpened() { return () => {}; }
}

export const libraryStorage: LibraryStorage = isTauri() ? new TauriLibraryStorage() : new BrowserLibraryStorage();
