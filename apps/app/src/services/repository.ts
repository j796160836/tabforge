import { isTauri } from "@tauri-apps/api/core";
import { clampCapo } from "@tabforge/core/capo";
import type { SongRecord, SongViewState } from "@tabforge/core/types";

const DEFAULT_STATE: SongViewState = {
  transpose: 0,
  capo: 0,
  zoom: 1,
  chordScale: 1,
  diagramScale: 1,
  displayMode: "name",
  diagramLayout: "none",
  instrument: "guitar",
  columns: 1,
  autoScrollSpeed: 0,
  scrollTop: 0,
};

export interface PreferencesRepository {
  /** `fallback` seeds a song that has no saved state yet, e.g. the capo written in its file. */
  getSongState(songId: string, fallback?: Partial<SongViewState>): Promise<SongViewState>;
  saveSongState(songId: string, state: SongViewState): Promise<void>;
  recentChords(songId: string): Promise<string[]>;
  recordChord(songId: string, chord: string): Promise<void>;
  saveDraft(songId: string, source: string, error?: string): Promise<void>;
  clearDraft(songId: string): Promise<void>;
  /** Records the content now shared with the file; `origin` says whether this app or the outside wrote it. */
  recordSync(songId: string, sync: SyncRecord): Promise<void>;
}

export interface SyncRecord {
  fileUri: string;
  baseSource: string;
  baseHash: string;
  origin: "local" | "external";
  deleted?: boolean;
}

class LocalPreferencesRepository implements PreferencesRepository {
  async getSongState(songId: string, fallback: Partial<SongViewState> = {}) {
    const stored = localStorage.getItem(`guitar-score.view.${songId}`);
    return normalizeSongViewState(stored ? JSON.parse(stored) : fallback);
  }
  async saveSongState(songId: string, state: SongViewState) {
    localStorage.setItem(`guitar-score.view.${songId}`, JSON.stringify({ ...state, savedAt: Date.now() }));
  }
  async recentChords(songId: string) {
    return JSON.parse(localStorage.getItem(`guitar-score.chords.${songId}`) ?? "[]") as string[];
  }
  async recordChord(songId: string, chord: string) {
    const recent = await this.recentChords(songId);
    localStorage.setItem(`guitar-score.chords.${songId}`, JSON.stringify([chord, ...recent.filter((item: string) => item !== chord)].slice(0, 10)));
  }
  async saveDraft(songId: string, source: string, error = "") {
    localStorage.setItem(`guitar-score.draft.${songId}`, JSON.stringify({ source, error, updatedAt: Date.now() }));
  }
  async clearDraft(songId: string) { localStorage.removeItem(`guitar-score.draft.${songId}`); }
  async recordSync(songId: string, sync: SyncRecord) {
    const key = `guitar-score.sync.${songId}`;
    const revision = (JSON.parse(localStorage.getItem(key) ?? "{}").revision ?? 0) + 1;
    localStorage.setItem(key, JSON.stringify({ ...sync, revision, deletedAt: sync.deleted ? Date.now() : null, updatedAt: Date.now() }));
  }
}

class SqlPreferencesRepository implements PreferencesRepository {
  private dbPromise = import("@tauri-apps/plugin-sql").then(({ default: Database }) => Database.load("sqlite:guitar-score.db"));
  async getSongState(songId: string, fallback: Partial<SongViewState> = {}) {
    const db = await this.dbPromise;
    const rows = await db.select<Array<{ state_json: string }>>("SELECT state_json FROM song_state WHERE song_id = $1", [songId]);
    return normalizeSongViewState(rows[0] ? JSON.parse(rows[0].state_json) : fallback);
  }
  async saveSongState(songId: string, state: SongViewState) {
    const db = await this.dbPromise;
    await db.execute("INSERT INTO song_state(song_id,state_json,updated_at) VALUES($1,$2,$3) ON CONFLICT(song_id) DO UPDATE SET state_json=$2,updated_at=$3", [songId, JSON.stringify({ ...state, savedAt: Date.now() }), Date.now()]);
  }
  async recentChords(songId: string) {
    const db = await this.dbPromise;
    const rows = await db.select<Array<{ chord: string }>>("SELECT chord FROM chord_usage WHERE song_id IN ($1,'*') ORDER BY last_used_at DESC LIMIT 10", [songId]);
    return [...new Set(rows.map((row) => row.chord))];
  }
  async recordChord(songId: string, chord: string) {
    const db = await this.dbPromise;
    await db.execute("INSERT INTO chord_usage(song_id,chord,use_count,last_used_at) VALUES($1,$2,1,$3) ON CONFLICT(song_id,chord) DO UPDATE SET use_count=use_count+1,last_used_at=$3", [songId, chord, Date.now()]);
  }
  async saveDraft(songId: string, source: string, error = "") {
    const db = await this.dbPromise;
    await db.execute("INSERT INTO draft_recovery(song_id,source,error,updated_at) VALUES($1,$2,$3,$4) ON CONFLICT(song_id) DO UPDATE SET source=$2,error=$3,updated_at=$4", [songId, source, error, Date.now()]);
  }
  async clearDraft(songId: string) {
    const db = await this.dbPromise;
    await db.execute("DELETE FROM draft_recovery WHERE song_id=$1", [songId]);
  }
  async recordSync(songId: string, sync: SyncRecord) {
    const db = await this.dbPromise;
    const now = Date.now();
    await db.execute(
      `INSERT INTO file_sync_state(song_id,file_uri,base_hash,base_source,revision,deleted_at,sync_source,updated_at) VALUES($1,$2,$3,$4,1,$5,$6,$7)
       ON CONFLICT(song_id) DO UPDATE SET file_uri=$2,base_hash=$3,base_source=$4,revision=revision+1,deleted_at=$5,sync_source=$6,updated_at=$7`,
      [songId, sync.fileUri, sync.baseHash, sync.baseSource, sync.deleted ? now : null, sync.origin, now],
    );
  }
}

type StoredSongViewState = Omit<Partial<SongViewState>, "displayMode" | "diagramLayout" | "instrument"> & { displayMode?: string; diagramLayout?: string; instrument?: string };

export function normalizeSongViewState(stored: StoredSongViewState): SongViewState {
  // "diagram" and "both" were display modes before diagrams got their own layout setting.
  const legacyDiagram = stored.displayMode === "diagram" || stored.displayMode === "both";
  const displayMode = stored.displayMode === "degree" || stored.displayMode === "lyrics" ? stored.displayMode : "name";
  const diagramLayout = ["none", "inline", "right", "bottom"].includes(stored.diagramLayout ?? "")
    ? stored.diagramLayout as SongViewState["diagramLayout"]
    : legacyDiagram ? "inline" : "none";
  return {
    ...DEFAULT_STATE,
    ...stored,
    displayMode,
    diagramLayout,
    instrument: stored.instrument === "ukulele" ? "ukulele" : "guitar",
    transpose: Math.round(Number(stored.transpose) || 0),
    capo: clampCapo(Number(stored.capo)),
    zoom: Math.min(3, Math.max(.75, Number(stored.zoom) || 1)),
    chordScale: Math.min(3, Math.max(.7, Number(stored.chordScale ?? stored.zoom) || 1)),
    diagramScale: Math.min(1.6, Math.max(.7, Number(stored.diagramScale) || 1)),
  };
}

export const preferencesRepository: PreferencesRepository = isTauri() ? new SqlPreferencesRepository() : new LocalPreferencesRepository();

export async function indexSongs(records: SongRecord[]) {
  if (!isTauri() || !records.length) return;
  const { default: Database } = await import("@tauri-apps/plugin-sql");
  const db = await Database.load("sqlite:guitar-score.db");
  for (const record of records) {
    const meta = record.document.metadata;
    const chords = [...record.document.source.matchAll(/\[([^\]]+)]/g)].map((match) => match[1]).join(" ");
    const lyrics = record.document.source.replace(/^\{[^}]+}$/gm, "").replace(/\[[^\]]+]/g, "");
    await db.execute(
      `INSERT INTO songs(id,file_uri,content_hash,modified_at,title,subtitle,artist,composer,key_name,original_key,capo,tempo,time_signature,tags_json,source_cache,favorite,archived,last_opened_at)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       ON CONFLICT(id) DO UPDATE SET file_uri=$2,content_hash=$3,modified_at=$4,title=$5,subtitle=$6,artist=$7,composer=$8,key_name=$9,original_key=$10,capo=$11,tempo=$12,time_signature=$13,tags_json=$14,source_cache=$15,favorite=$16,archived=$17,last_opened_at=$18`,
      [record.id, record.fileRef.uri, record.contentHash ?? "", record.modifiedAt, meta.title, meta.subtitle, meta.artist, meta.composer, meta.key, meta.originalKey, meta.capo, meta.tempo, meta.timeSignature, JSON.stringify(meta.tags), record.document.source, record.favorite ? 1 : 0, record.archived ? 1 : 0, record.lastOpenedAt],
    );
    await db.execute("DELETE FROM song_search_fts WHERE song_id=$1", [record.id]);
    await db.execute("INSERT INTO song_search_fts(song_id,title,artist,composer,tags,lyrics,chords) VALUES($1,$2,$3,$4,$5,$6,$7)", [record.id, meta.title, meta.artist, meta.composer, meta.tags.join(" "), lyrics, chords]);
  }
}
