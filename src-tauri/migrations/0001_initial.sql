PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS library_roots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uri TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL,
  display_name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS songs (
  id TEXT PRIMARY KEY,
  file_uri TEXT NOT NULL UNIQUE,
  content_hash TEXT NOT NULL,
  modified_at INTEGER NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  artist TEXT NOT NULL DEFAULT '',
  composer TEXT NOT NULL DEFAULT '',
  key_name TEXT NOT NULL DEFAULT '',
  original_key TEXT NOT NULL DEFAULT '',
  capo INTEGER NOT NULL DEFAULT 0,
  tempo INTEGER,
  time_signature TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  source_cache TEXT NOT NULL DEFAULT '',
  favorite INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  last_opened_at INTEGER NOT NULL DEFAULT 0
);

CREATE VIRTUAL TABLE IF NOT EXISTS song_search_fts USING fts5(song_id UNINDEXED, title, artist, composer, tags, lyrics, chords, tokenize='unicode61');

CREATE TABLE IF NOT EXISTS song_state (
  song_id TEXT PRIMARY KEY,
  state_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS chord_voicings (
  id TEXT PRIMARY KEY,
  chord TEXT NOT NULL,
  name TEXT NOT NULL,
  tuning_json TEXT NOT NULL,
  base_fret INTEGER NOT NULL DEFAULT 1,
  frets_json TEXT NOT NULL,
  fingers_json TEXT NOT NULL,
  barres_json TEXT NOT NULL DEFAULT '[]',
  builtin INTEGER NOT NULL DEFAULT 0,
  preferred INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS chord_usage (
  song_id TEXT NOT NULL,
  chord TEXT NOT NULL,
  voicing_id TEXT,
  use_count INTEGER NOT NULL DEFAULT 1,
  last_used_at INTEGER NOT NULL,
  PRIMARY KEY(song_id, chord)
);

CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS draft_recovery (song_id TEXT PRIMARY KEY, source TEXT NOT NULL, error TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS file_sync_state (song_id TEXT PRIMARY KEY, file_uri TEXT NOT NULL, base_hash TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, deleted_at INTEGER, sync_source TEXT, updated_at INTEGER NOT NULL);
