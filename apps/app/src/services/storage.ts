import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { open, save } from "@tauri-apps/plugin-dialog";
import { BaseDirectory, exists, mkdir, readDir, readTextFile, remove, rename, stat, writeTextFile } from "@tauri-apps/plugin-fs";
import { parseChordPro } from "@tabforge/core/chordpro";
import type { FileRef, SongRecord } from "@tabforge/core/types";

const MOBILE_LIBRARY_ROOT = "songs";
const MOBILE_URI_PREFIX = "appdata://";
let mobileRuntimePromise: Promise<boolean> | undefined;

export interface LibraryStorage {
  chooseLibraryRoot(): Promise<string | null>;
  scanLibrary(root?: string): Promise<SongRecord[]>;
  readSong(fileRef: FileRef): Promise<{ source: string; hash: string }>;
  writeSongAtomic(fileRef: FileRef, source: string, expectedHash?: string): Promise<string>;
  createSong(source: string, title: string): Promise<SongRecord>;
  importSongs(): Promise<SongRecord[]>;
  exportSong(song: SongRecord): Promise<void>;
  /** Re-reads one file; null when it no longer exists. */
  readSongFile(fileRef: FileRef): Promise<SongRecord | null>;
  /** Watches the library folder for changes from other apps or sync tools; returns a stop function. */
  watchLibrary(onChange: (paths: string[]) => void): Promise<() => void>;
  /** Saves `source` as a new file next to `original`, leaving the original untouched. */
  createConflictCopy(original: FileRef, source: string, label: string): Promise<SongRecord>;
  deleteSong(fileRef: FileRef): Promise<void>;
}

interface NativeSongFile {
  path: string;
  display_name: string;
  source: string;
  hash: string;
  modified_at: number;
}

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
  return `${(safe || "未命名曲譜").slice(0, 80)}.cho`;
}

function mobileRelativePath(fileRef: FileRef) {
  if (fileRef.scheme !== "appdata" || !fileRef.uri.startsWith(MOBILE_URI_PREFIX)) throw new Error("不是 App 沙盒內的曲譜");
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
    if (await hashSource(current) !== expectedHash) throw new Error("FILE_CONFLICT: 檔案已在其他程式中修改");
  }
  const tempPath = `${relativePath}.${crypto.randomUUID()}.tmp`;
  await writeTextFile(tempPath, source, { baseDir: BaseDirectory.AppData });
  await rename(tempPath, relativePath, { oldPathBaseDir: BaseDirectory.AppData, newPathBaseDir: BaseDirectory.AppData });
  return hashSource(source);
}

class TauriLibraryStorage implements LibraryStorage {
  async chooseLibraryRoot() {
    if (await isMobileRuntime()) {
      await ensureMobileLibrary();
      localStorage.setItem("guitar-score.library-root", `${MOBILE_URI_PREFIX}${MOBILE_LIBRARY_ROOT}`);
      return `${MOBILE_URI_PREFIX}${MOBILE_LIBRARY_ROOT}`;
    }
    const selected = await open({ directory: true, multiple: false, title: "選擇曲譜資料夾" });
    if (!selected) return null;
    const root = selected;
    localStorage.setItem("guitar-score.library-root", root);
    return root;
  }

  async scanLibrary(root = localStorage.getItem("guitar-score.library-root") ?? undefined) {
    if (await isMobileRuntime()) {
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
    if (!root) return [];
    return (await invoke<NativeSongFile[]>("scan_library", { root })).map(nativeToRecord);
  }

  async readSong(fileRef: FileRef) {
    if (fileRef.scheme === "appdata") {
      const source = await readTextFile(mobileRelativePath(fileRef), { baseDir: BaseDirectory.AppData });
      return { source, hash: await hashSource(source) };
    }
    return invoke<{ source: string; hash: string }>("read_song", { path: fileRef.uri });
  }

  async writeSongAtomic(fileRef: FileRef, source: string, expectedHash?: string) {
    if (fileRef.scheme === "appdata") return writeMobileSong(fileRef, source, expectedHash);
    return invoke<string>("write_song_atomic", { path: fileRef.uri, source, expectedHash });
  }

  async createSong(source: string, title: string): Promise<SongRecord> {
    if (await isMobileRuntime()) {
      const stableSource = ensureStableAppId(source);
      const relativePath = await uniqueMobilePath(title);
      await writeTextFile(relativePath, stableSource, { baseDir: BaseDirectory.AppData });
      return mobileRecord(relativePath, stableSource);
    }
    const root = localStorage.getItem("guitar-score.library-root");
    if (!root) throw new Error("尚未設定曲譜資料夾");
    return nativeToRecord(await invoke<NativeSongFile>("create_song_file", { root, source, title }));
  }

  async importSongs() {
    const selected = await open({ multiple: true, directory: false, filters: [{ name: "ChordPro 曲譜", extensions: ["cho", "chordpro", "crd", "txt"] }] });
    if (!selected) return [];
    const paths = Array.isArray(selected) ? selected.map(String) : [String(selected)];
    if (await isMobileRuntime()) {
      const imported: SongRecord[] = [];
      for (const uri of paths) {
        const source = ensureStableAppId(await readTextFile(uri));
        const document = parseChordPro(source);
        const relativePath = await uniqueMobilePath(document.metadata.title);
        await writeTextFile(relativePath, source, { baseDir: BaseDirectory.AppData });
        imported.push(await mobileRecord(relativePath, source));
      }
      return imported;
    }
    return (await invoke<NativeSongFile[]>("read_song_files", { paths })).map(nativeToRecord);
  }

  async exportSong(song: SongRecord) {
    const path = await save({ defaultPath: song.fileRef.displayName, filters: [{ name: "ChordPro 曲譜", extensions: ["cho"] }] });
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
    const [file] = await invoke<NativeSongFile[]>("read_song_files", { paths: [fileRef.uri] });
    return file ? nativeToRecord(file) : null;
  }

  async watchLibrary(onChange: (paths: string[]) => void) {
    // The mobile sandbox only changes through the app itself.
    const root = localStorage.getItem("guitar-score.library-root");
    if (await isMobileRuntime() || !root) return () => {};
    const unlisten = await listen<{ paths: string[] }>("library-changed", (event) => onChange(event.payload.paths));
    await invoke("watch_library", { root });
    return () => { unlisten(); void invoke("unwatch_library"); };
  }

  async createConflictCopy(original: FileRef, source: string, label: string) {
    if (original.scheme === "appdata") {
      const relativePath = await uniqueMobilePath(`${original.displayName.replace(/\.[^.]+$/, "")}（衝突副本 ${label}）`);
      await writeTextFile(relativePath, source, { baseDir: BaseDirectory.AppData });
      return mobileRecord(relativePath, source);
    }
    return nativeToRecord(await invoke<NativeSongFile>("create_conflict_copy", { original: original.uri, source, label }));
  }

  async deleteSong(fileRef: FileRef) {
    if (fileRef.scheme === "appdata") await remove(mobileRelativePath(fileRef), { baseDir: BaseDirectory.AppData });
    else if (fileRef.scheme === "path") await invoke("delete_song_file", { path: fileRef.uri });
  }
}

class BrowserLibraryStorage implements LibraryStorage {
  async chooseLibraryRoot() {
    localStorage.setItem("guitar-score.library-root", "browser://local-library");
    return "browser://local-library";
  }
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
}

export const libraryStorage: LibraryStorage = isTauri() ? new TauriLibraryStorage() : new BrowserLibraryStorage();
