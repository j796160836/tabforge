import { beforeEach, describe, expect, it, vi } from "vitest";

// A mobile Tauri runtime: native commands and the library-folder plugin answer from `native`.
const native = vi.hoisted(() => ({
  calls: [] as Array<{ command: string; args?: Record<string, unknown> }>,
  handlers: {} as Record<string, (args?: Record<string, unknown>) => unknown>,
}));

vi.mock("@tauri-apps/api/core", () => ({
  isTauri: () => true,
  invoke: async (command: string, args?: Record<string, unknown>) => {
    native.calls.push({ command, args });
    if (command === "runtime_platform") return "mobile";
    const handler = native.handlers[command];
    if (!handler) throw new Error(`unexpected command ${command}`);
    return handler(args);
  },
}));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: async () => null, save: async () => null }));
vi.mock("@tauri-apps/plugin-fs", () => ({ BaseDirectory: { AppData: 1 } }));

const { fileRefForUri, libraryFor, libraryStorage } = await import("./storage");

const TREE = "content://com.android.externalstorage.documents/tree/primary%3ASongs";
const DOC = `${TREE}/document/primary%3ASongs%2F%E5%A4%9C%E8%BB%8A.cho`;
const SOURCE = "{x-app-id: night}\n{title: 夜車}\n[G]歌詞";
const song = (uri: string, source = SOURCE) => ({ uri, displayName: "夜車.cho", source, hash: `hash-${source.length}`, modifiedAt: 5 });
const called = (command: string) => native.calls.filter((call) => call.command === command);

beforeEach(() => {
  native.calls.length = 0;
  native.handlers = {};
  localStorage.clear();
});

describe("file refs", () => {
  it("tells the scheme and display name from any URI the app meets", () => {
    expect(fileRefForUri(DOC)).toEqual({ scheme: "content", uri: DOC, displayName: "夜車.cho" });
    expect(fileRefForUri("file:///private/var/mobile/Inbox/%E6%99%B4%E5%A4%A9.cho").displayName).toBe("晴天.cho");
    expect(fileRefForUri("/Users/me/Songs/夜車.cho")).toMatchObject({ scheme: "path", displayName: "夜車.cho" });
    expect(fileRefForUri("C:\\Songs\\夜車.cho")).toMatchObject({ scheme: "path", displayName: "夜車.cho" });
    expect(fileRefForUri("appdata://songs/a.cho").scheme).toBe("appdata");
  });

  it("picks the library kind from the stored root", () => {
    expect(libraryFor("/Users/me/Songs", false)).toEqual({ kind: "desktop", root: "/Users/me/Songs" });
    expect(libraryFor(null, true)).toEqual({ kind: "sandbox" });
    expect(libraryFor("appdata://songs", true)).toEqual({ kind: "sandbox" });
    expect(libraryFor(TREE, true)).toEqual({ kind: "android", root: TREE });
    expect(libraryFor("/private/var/mobile/Library/Mobile Documents/com~apple~CloudDocs/Songs", true).kind).toBe("ios");
  });
});

describe("android folder", () => {
  beforeEach(() => {
    localStorage.setItem("guitar-score.library-root", TREE);
    native.handlers["plugin:library-folder|restore_folder"] = () => ({ root: TREE, name: "Songs" });
  });

  it("lists, saves and copies songs through the plugin", async () => {
    native.handlers["plugin:library-folder|list_songs"] = () => ({ songs: [song(DOC)] });
    native.handlers["plugin:library-folder|write_text"] = () => ({ hash: "new-hash" });
    native.handlers["plugin:library-folder|create_song"] = (args) => song(`${TREE}/document/copy.cho`, String(args?.source));

    const [record] = await libraryStorage.scanLibrary();
    expect(record.fileRef).toEqual({ scheme: "content", uri: DOC, displayName: "夜車.cho" });
    expect(record.id).toBe("night");

    expect(await libraryStorage.writeSongAtomic(record.fileRef, "changed", "hash-1")).toBe("new-hash");
    expect(called("plugin:library-folder|write_text")[0].args).toEqual({ uri: DOC, source: "changed", expectedHash: "hash-1" });

    await libraryStorage.createConflictCopy(record.fileRef, "mine", "2026-11-29 1200");
    expect(called("plugin:library-folder|create_song")[0].args).toEqual({ root: TREE, title: "夜車（衝突副本 2026-11-29 1200）", source: "mine", sibling: DOC });
  });

  it("falls back to the in-app library when the folder grant is gone", async () => {
    native.handlers["plugin:library-folder|restore_folder"] = () => ({ root: null });
    await expect(libraryStorage.scanLibrary()).rejects.toThrow("FOLDER_LOST");
    expect(localStorage.getItem("guitar-score.library-root")).toBe("appdata://songs");
  });
});

describe("ios folder", () => {
  it("restores the bookmark, downloads placeholders, then scans the path natively", async () => {
    localStorage.setItem("guitar-score.library-root", "/old/container/Songs");
    localStorage.setItem("guitar-score.library-name", "Songs");
    native.handlers["plugin:library-folder|restore_folder"] = () => ({ root: "/new/container/Songs", name: "Songs" });
    native.handlers["plugin:library-folder|prepare_folder"] = () => ({ pending: 2 });
    native.handlers.scan_library = () => [{ path: "/new/container/Songs/夜車.cho", display_name: "夜車.cho", source: SOURCE, hash: "h", modified_at: 1 }];

    const [record] = await libraryStorage.scanLibrary();
    expect(record.fileRef.scheme).toBe("path");
    expect(called("scan_library")[0].args).toEqual({ root: "/new/container/Songs" });
    expect(called("plugin:library-folder|prepare_folder")[0].args).toEqual({ root: "/new/container/Songs" });
    expect(localStorage.getItem("guitar-score.library-root")).toBe("/new/container/Songs");
    expect(libraryStorage.libraryName()).toBe("Songs");
  });
});

describe("opened files", () => {
  it("reads every handed-over file and skips ones that cannot be read", async () => {
    localStorage.setItem("guitar-score.library-root", "appdata://songs");
    native.handlers.take_opened_files = () => ["file:///Inbox/a.cho", "content://gone/doc"];
    native.handlers["plugin:library-folder|read_text"] = (args) => {
      if (String(args?.uri).startsWith("content://gone")) throw new Error("missing");
      return song(String(args?.uri));
    };
    const opened = await libraryStorage.takeOpenedFiles();
    expect(opened).toHaveLength(1);
    expect(opened[0].fileRef.scheme).toBe("file");
  });
});
