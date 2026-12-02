import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseChordPro } from "@tabforge/core/chordpro";
import type { FileRef, SongRecord } from "@tabforge/core/types";

// An in-memory song folder standing in for the Tauri file system, with a watcher we can trigger.
const disk = vi.hoisted(() => ({ files: new Map<string, string>(), watcher: null as ((paths: string[]) => void) | null, opened: [] as string[], openedListener: null as (() => void) | null }));
const hash = (source: string) => `h${source.length}:${[...source].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7)}`;
const record = (path: string): SongRecord => {
  const source = disk.files.get(path)!;
  const document = parseChordPro(source);
  return { id: document.metadata.appId, fileRef: { scheme: "path", uri: path, displayName: path.split("/").pop()! }, document, modifiedAt: 1, lastOpenedAt: 0, favorite: false, contentHash: hash(source), baseSource: source };
};

vi.mock("./services/storage", () => ({
  isMobileRuntime: async () => false,
  fileRefForUri: (uri: string) => ({ scheme: "path", uri, displayName: uri.split("/").pop() }),
  libraryStorage: {
    libraryName: () => null,
    hasLibrary: async () => true,
    takeOpenedFiles: async () => disk.opened.splice(0).map(record),
    onFilesOpened: async (onOpened: () => void) => { disk.openedListener = onOpened; return () => { disk.openedListener = null; }; },
    importSource: async (source: string) => {
      const path = `/songs/imported-${disk.files.size}.cho`;
      disk.files.set(path, source);
      return record(path);
    },
    chooseLibraryRoot: async () => "/songs",
    scanLibrary: async () => [...disk.files.keys()].filter((path) => path.startsWith("/songs/")).map(record),
    readSong: async (fileRef: FileRef) => ({ source: disk.files.get(fileRef.uri)!, hash: hash(disk.files.get(fileRef.uri)!) }),
    readSongFile: async (fileRef: FileRef) => disk.files.has(fileRef.uri) ? record(fileRef.uri) : null,
    writeSongAtomic: async (fileRef: FileRef, source: string, expectedHash?: string) => {
      const current = disk.files.get(fileRef.uri);
      if (expectedHash && current !== undefined && hash(current) !== expectedHash) throw new Error("FILE_CONFLICT: 檔案已在其他程式中修改");
      disk.files.set(fileRef.uri, source);
      return hash(source);
    },
    createSong: async () => { throw new Error("not used"); },
    importSongs: async () => [],
    exportSong: async () => {},
    watchLibrary: async (onChange: (paths: string[]) => void) => { disk.watcher = onChange; return () => { disk.watcher = null; }; },
    createConflictCopy: async (original: FileRef, source: string, label: string) => {
      const path = original.uri.replace(/\.cho$/, `（衝突副本 ${label}）.cho`);
      disk.files.set(path, source);
      return record(path);
    },
    deleteSong: async (fileRef: FileRef) => { disk.files.delete(fileRef.uri); },
  },
}));
// CodeMirror and Tiptap need real layout; a textarea is enough to drive edits.
vi.mock("./components/CodeEditor", () => ({ CodeEditor: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => <textarea aria-label="原始碼" value={value} onChange={(event) => onChange(event.target.value)} /> }));
vi.mock("./components/VisualEditor", () => ({ VisualEditor: () => null }));

const { default: App } = await import("./App");

const PATH = "/songs/夜車.cho";
const SOURCE = ["{x-app-id: night}", "{title: 夜車}", "{key: G}", "", "[G]第一行歌詞", "[C]第二行歌詞"].join("\n");
const replaceLine = (text: string, from: string, to: string) => text.replace(from, to);

/** Another device changes the file through the sync folder. */
async function externalEdit(source: string | null) {
  if (source === null) disk.files.delete(PATH); else disk.files.set(PATH, source);
  await act(async () => disk.watcher?.([PATH]));
}

async function openEditor() {
  render(<App />);
  await screen.findByRole("heading", { name: "夜車", level: 1 });
  await waitFor(() => expect(disk.watcher).not.toBeNull());
  fireEvent.click(screen.getAllByRole("button", { name: /製譜/ })[0]);
  return screen.getByLabelText("原始碼") as HTMLTextAreaElement;
}

describe("library sync", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("guitar-score.library-root", "/songs");
    window.__TAURI_INTERNALS__ = {};
    disk.files.clear();
    disk.files.set(PATH, SOURCE);
  });
  afterEach(() => { cleanup(); delete window.__TAURI_INTERNALS__; });

  it("reloads a song changed on another device", async () => {
    const editor = await openEditor();
    const changed = replaceLine(SOURCE, "第二行歌詞", "另一台改的");
    await externalEdit(changed);
    await waitFor(() => expect(editor.value).toBe(changed), { timeout: 2000 });
    expect(await screen.findByText(/已由其他裝置或程式更新/)).toBeInTheDocument();
  });

  it("merges a local edit with a change to another line", async () => {
    const editor = await openEditor();
    fireEvent.change(editor, { target: { value: replaceLine(SOURCE, "第一行歌詞", "本機改的") } });
    await externalEdit(replaceLine(SOURCE, "第二行歌詞", "另一台改的"));
    const merged = replaceLine(replaceLine(SOURCE, "第一行歌詞", "本機改的"), "第二行歌詞", "另一台改的");
    await waitFor(() => expect(disk.files.get(PATH)).toBe(merged), { timeout: 3000 });
    expect(editor.value).toBe(merged);
    expect(screen.getByText(/已自動合併/)).toBeInTheDocument();
  });

  it("keeps both versions when the same line changed, and lets the copy win", async () => {
    const editor = await openEditor();
    const mine = replaceLine(SOURCE, "第一行歌詞", "本機的版本");
    const theirs = replaceLine(SOURCE, "第一行歌詞", "另一台的版本");
    fireEvent.change(editor, { target: { value: mine } });
    await externalEdit(theirs);

    await screen.findByText(/你的修改另存為衝突副本/, undefined, { timeout: 2000 });
    expect(disk.files.get(PATH)).toBe(theirs);
    const copyPath = [...disk.files.keys()].find((path) => path.includes("衝突副本"))!;
    const copy = parseChordPro(disk.files.get(copyPath)!);
    expect(copy.metadata.conflictOf).toBe("night");
    expect(copy.source).toContain("本機的版本");

    fireEvent.click(screen.getAllByRole("button", { name: /衝突副本/ })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: /彈奏/ })[0]);
    fireEvent.click(await screen.findByRole("button", { name: "以此版本取代原曲" }));
    fireEvent.click(screen.getByRole("button", { name: "確定取代" }));
    await waitFor(() => expect(disk.files.has(copyPath)).toBe(false));
    expect(disk.files.get(PATH)).toBe(mine);
  });

  it("asks nothing and drops a song deleted elsewhere", async () => {
    await openEditor();
    await externalEdit(null);
    expect(await screen.findByText(/已在其他裝置或程式中刪除/, undefined, { timeout: 2000 })).toBeInTheDocument();
  });

  it("recreates a deleted file when local edits are pending", async () => {
    const editor = await openEditor();
    const mine = replaceLine(SOURCE, "第一行歌詞", "還沒存的");
    fireEvent.change(editor, { target: { value: mine } });
    await externalEdit(null);
    await waitFor(() => expect(disk.files.get(PATH)).toBe(mine), { timeout: 3000 });
  });
});

describe("open with", () => {
  const OUTSIDE = "/downloads/晴天.cho";
  const OUTSIDE_SOURCE = ["{x-app-id: sunny}", "{title: 晴天}", "", "[C]晴天歌詞"].join("\n");

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("guitar-score.library-root", "/songs");
    window.__TAURI_INTERNALS__ = {};
    disk.files.clear();
    disk.files.set(PATH, SOURCE);
    disk.opened.length = 0;
  });
  afterEach(() => { cleanup(); delete window.__TAURI_INTERNALS__; });

  async function openFromOutside(path: string, source: string) {
    disk.files.set(path, source);
    disk.opened.push(path);
    render(<App />);
    await screen.findByRole("alertdialog");
  }

  it("copies an opened file into the library", async () => {
    await openFromOutside(OUTSIDE, OUTSIDE_SOURCE);
    fireEvent.click(screen.getByRole("button", { name: /複製到歌本庫/ }));
    expect(await screen.findByText(/已將「晴天」複製到歌本庫/)).toBeInTheDocument();
    const copied = [...disk.files.keys()].find((path) => path.startsWith("/songs/imported-"))!;
    expect(disk.files.get(copied)).toBe(OUTSIDE_SOURCE);
    expect(screen.getByRole("heading", { name: "晴天", level: 1 })).toBeInTheDocument();
  });

  it("opens a file in place and saves edits back to it", async () => {
    await openFromOutside(OUTSIDE, OUTSIDE_SOURCE);
    fireEvent.click(screen.getByRole("button", { name: /僅開啟/ }));
    await screen.findByRole("heading", { name: "晴天", level: 1 });
    fireEvent.click(screen.getAllByRole("button", { name: /製譜/ })[0]);
    const editor = screen.getByLabelText("原始碼") as HTMLTextAreaElement;
    const edited = OUTSIDE_SOURCE.replace("晴天歌詞", "改過的歌詞");
    fireEvent.change(editor, { target: { value: edited } });
    await waitFor(() => expect(disk.files.get(OUTSIDE)).toBe(edited), { timeout: 3000 });
    expect([...disk.files.keys()].some((path) => path.startsWith("/songs/imported-"))).toBe(false);
  });

  it("offers the library version when the file is a song already in the library", async () => {
    await openFromOutside("/downloads/夜車 copy.cho", SOURCE);
    expect(screen.queryByRole("button", { name: /複製到歌本庫/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /開啟歌本庫中的版本/ }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("heading", { name: "夜車", level: 1 })).toBeInTheDocument();
  });

  it("collects files opened while the app is running", async () => {
    render(<App />);
    await screen.findByRole("heading", { name: "夜車", level: 1 });
    await waitFor(() => expect(disk.openedListener).not.toBeNull());
    disk.files.set(OUTSIDE, OUTSIDE_SOURCE);
    disk.opened.push(OUTSIDE);
    await act(async () => disk.openedListener?.());
    expect(await screen.findByRole("alertdialog")).toHaveTextContent("晴天");
  });
});
