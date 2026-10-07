import { mergeThreeWay } from "./merge";
import type { SongRecord } from "./types";

export type SyncDecision =
  /** Disk already matches the local text. */
  | { type: "in-sync" }
  /** Only the local text changed; the pending save will write it. */
  | { type: "local-ahead" }
  /** Only the disk changed (another device or app); take it. */
  | { type: "reload"; source: string }
  /** Both changed on different lines; take the merge and write it back. */
  | { type: "merged"; source: string }
  /** Both changed the same lines; keep the disk version and save the local one as a conflict copy. */
  | { type: "conflict"; disk: string; local: string }
  /** Deleted on disk with no local edits. */
  | { type: "deleted" }
  /** Deleted on disk while local edits were pending; write the local text back. */
  | { type: "restore"; source: string };

/**
 * Decides how to reconcile a song with its file. `base` is the last content known to be on disk,
 * `local` is what the app holds, `disk` is the file now (null when it no longer exists).
 */
export function reconcile(base: string, local: string, disk: string | null): SyncDecision {
  if (disk === null) return local === base ? { type: "deleted" } : { type: "restore", source: local };
  if (disk === local) return { type: "in-sync" };
  if (local === base) return { type: "reload", source: disk };
  if (disk === base) return { type: "local-ahead" };
  const result = mergeThreeWay(base, local, disk);
  return result.ok ? { type: "merged", source: result.merged } : { type: "conflict", disk, local };
}

const APP_ID = /^\{x-app-id:[^}]*}[ \t]*$/im;
const CONFLICT_OF = /^\{x-conflict-of:[^}]*}[ \t]*\r?\n?/im;

/** Gives a conflict copy its own identity and records which song it came from. */
export function asConflictCopy(source: string, originalId: string, copyId: string = crypto.randomUUID()): string {
  const header = `{x-app-id: ${copyId}}\n{x-conflict-of: ${originalId}}`;
  const clean = source.replace(CONFLICT_OF, "");
  return APP_ID.test(clean) ? clean.replace(APP_ID, header) : `${header}\n${clean}`;
}

/** Turns a conflict copy back into the original song's text, e.g. when the copy wins. */
export function asOriginal(source: string, originalId: string): string {
  const clean = source.replace(CONFLICT_OF, "");
  return APP_ID.test(clean) ? clean.replace(APP_ID, `{x-app-id: ${originalId}}`) : `{x-app-id: ${originalId}}\n${clean}`;
}

/** "2026-10-07 2333" — used in conflict copy filenames. */
export function conflictLabel(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}${pad(date.getMinutes())}`;
}

/** Id of the song a record is a conflict copy of, or undefined for ordinary songs. */
export function conflictOriginId(record: SongRecord): string | undefined {
  return record.conflictOf || record.document.metadata.conflictOf || undefined;
}

/**
 * Sync tools (Dropbox, iCloud, OneDrive) make their own conflict copies, which keep the original
 * {x-app-id}. Keep the shortest filename as the song and mark the others as its conflict copies.
 */
export function dedupeSongIds(records: SongRecord[]): SongRecord[] {
  const groups = new Map<string, SongRecord[]>();
  for (const record of records) groups.set(record.id, [...(groups.get(record.id) ?? []), record]);
  return records.map((record) => {
    const group = groups.get(record.id)!;
    if (group.length === 1) return record;
    const primary = [...group].sort((a, b) => a.fileRef.displayName.length - b.fileRef.displayName.length || a.modifiedAt - b.modifiedAt)[0];
    if (record === primary) return record;
    return { ...record, id: `${record.id}~${pathHash(record.fileRef.uri)}`, conflictOf: record.id };
  });
}

/** Short stable hash of a file path, so each copy keeps the same id across rescans. */
function pathHash(path: string) {
  let hash = 5381;
  for (let index = 0; index < path.length; index += 1) hash = (hash * 33) ^ path.charCodeAt(index);
  return (hash >>> 0).toString(36);
}
