import { describe, expect, it } from "vitest";
import { parseChordPro } from "./chordpro";
import { asConflictCopy, asOriginal, conflictLabel, conflictOriginId, dedupeSongIds, reconcile } from "./sync";
import type { SongRecord } from "./types";

const base = "{x-app-id: song-1}\n{title: 夜車}\n[G]第一行\n[C]第二行";
const edit = (from: string, to: string, text = base) => text.replace(from, to);

describe("reconcile", () => {
  it("does nothing when the disk already matches or only the app changed", () => {
    expect(reconcile(base, base, base)).toEqual({ type: "in-sync" });
    expect(reconcile(base, edit("第一行", "改"), base)).toEqual({ type: "local-ahead" });
  });

  it("reloads changes made elsewhere when there are no local edits", () => {
    const disk = edit("第二行", "別處改的");
    expect(reconcile(base, base, disk)).toEqual({ type: "reload", source: disk });
  });

  it("merges edits to different lines", () => {
    const local = edit("第一行", "本機改的");
    const disk = edit("第二行", "別處改的");
    expect(reconcile(base, local, disk)).toEqual({ type: "merged", source: edit("第二行", "別處改的", local) });
  });

  it("reports a conflict when both change the same line", () => {
    const local = edit("第一行", "本機");
    const disk = edit("第一行", "別處");
    expect(reconcile(base, local, disk)).toEqual({ type: "conflict", disk, local });
  });

  it("deletes or restores when the file disappears", () => {
    expect(reconcile(base, base, null)).toEqual({ type: "deleted" });
    const local = edit("第一行", "還沒存");
    expect(reconcile(base, local, null)).toEqual({ type: "restore", source: local });
  });
});

describe("conflict copies", () => {
  it("gives the copy its own id and links it back to the original", () => {
    const copy = asConflictCopy(base, "song-1", "copy-1");
    const document = parseChordPro(copy);
    expect(document.metadata.appId).toBe("copy-1");
    expect(document.metadata.conflictOf).toBe("song-1");
    expect(copy).toContain("{title: 夜車}");
  });

  it("restores the original identity when the copy wins", () => {
    const restored = asOriginal(asConflictCopy(base, "song-1", "copy-1"), "song-1");
    expect(restored).toBe(base);
    expect(parseChordPro(restored).metadata.conflictOf).toBe("");
  });

  it("labels copies with the date and time", () => {
    expect(conflictLabel(new Date(2026, 9, 7, 23, 5))).toBe("2026-10-07 2305");
  });
});

describe("dedupeSongIds", () => {
  const record = (displayName: string, modifiedAt = 0): SongRecord => ({
    id: "song-1",
    fileRef: { scheme: "path", uri: `/songs/${displayName}`, displayName },
    document: parseChordPro(base),
    modifiedAt,
    lastOpenedAt: 0,
    favorite: false,
  });

  it("marks sync-tool copies that share the original id", () => {
    const [original, copy] = dedupeSongIds([record("夜車.cho"), record("夜車 (Johnny's conflicted copy).cho")]);
    expect(original.id).toBe("song-1");
    expect(conflictOriginId(original)).toBeUndefined();
    expect(copy.id).not.toBe("song-1");
    expect(conflictOriginId(copy)).toBe("song-1");
    expect(dedupeSongIds([record("夜車.cho"), record("夜車 (Johnny's conflicted copy).cho")])[1].id).toBe(copy.id);
  });

  it("leaves unique songs alone", () => {
    const single = record("夜車.cho");
    expect(dedupeSongIds([single])[0]).toBe(single);
  });
});
