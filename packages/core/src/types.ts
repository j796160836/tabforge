export type Accidental = "#" | "b" | "";

export interface ChordSymbol {
  raw: string;
  root: string;
  accidental: Accidental;
  suffix: string;
  bass?: { root: string; accidental: Accidental };
}

export type InlineToken =
  | { type: "text"; value: string }
  | { type: "chord"; value: string; chord: ChordSymbol | null };

export type SongBlock =
  | { type: "line"; raw: string; tokens: InlineToken[] }
  | { type: "blank"; raw: string }
  | { type: "comment"; raw: string; value: string }
  | { type: "directive"; raw: string; name: string; value: string }
  | { type: "section-start"; raw: string; kind: string; label: string }
  | { type: "section-end"; raw: string; kind: string };

export interface SongMetadata {
  title: string;
  subtitle: string;
  artist: string;
  composer: string;
  lyricist: string;
  arranger: string;
  key: string;
  originalKey: string;
  maleKey: string;
  femaleKey: string;
  timeSignature: string;
  tempo: number | null;
  capo: number;
  tags: string[];
  appId: string;
  /** {x-conflict-of}: id of the song this file is a conflict copy of. */
  conflictOf: string;
}

export interface SongDocument {
  metadata: SongMetadata;
  blocks: SongBlock[];
  source: string;
  revision: number;
  errors: ParseIssue[];
}

export interface ParseIssue {
  line: number;
  /** Translated when parsed; render `code` with `params` instead to follow later language changes. */
  message: string;
  code: "parse.unknownDirective" | "parse.unknownChord" | "parse.capoConflict";
  params?: Record<string, string | number>;
  severity: "warning" | "error";
}

export interface FileRef {
  uri: string;
  scheme: "path" | "file" | "content" | "appdata" | "memory";
  displayName: string;
}

export interface SongRecord {
  id: string;
  fileRef: FileRef;
  document: SongDocument;
  modifiedAt: number;
  lastOpenedAt: number;
  favorite: boolean;
  contentHash?: string;
  /** Last content known to be on disk; the common ancestor when merging external changes. */
  baseSource?: string;
  /** Set for sync-tool conflict copies that still carry the original {x-app-id}. */
  conflictOf?: string;
  archived?: boolean;
}

export type Instrument = "guitar" | "ukulele";

export interface ChordVoicing {
  id: string;
  instrument: Instrument;
  chord: string;
  name: string;
  tuning: string[];
  baseFret: number;
  frets: number[];
  fingers: number[];
  barres?: number[];
  builtin: boolean;
}

/** "lyrics" hides chords entirely. */
export type ChordDisplayMode = "name" | "degree" | "lyrics";

/** Where chord diagrams are drawn: under each chord name, or collected once beside or below the score. */
export type DiagramLayout = "none" | "inline" | "right" | "bottom";

export interface SongViewState {
  transpose: number;
  capo: number;
  zoom: number;
  chordScale: number;
  diagramScale: number;
  displayMode: ChordDisplayMode;
  diagramLayout: DiagramLayout;
  instrument: Instrument;
  columns: 1 | 2;
  autoScrollSpeed: number;
  scrollTop: number;
  /** Set when the state has been saved at least once, i.e. the song was played before. */
  savedAt?: number;
}
