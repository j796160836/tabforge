import { capoLabel, clampCapo, equivalentCapo } from "./capo";
import { t } from "./i18n";
import type {
  Accidental,
  ChordSymbol,
  InlineToken,
  SongBlock,
  SongDocument,
  SongMetadata,
} from "./types";

const META_NAMES: Record<string, keyof SongMetadata> = {
  title: "title",
  t: "title",
  subtitle: "subtitle",
  artist: "artist",
  composer: "composer",
  lyricist: "lyricist",
  arranger: "arranger",
  key: "key",
  original_key: "originalKey",
  "x-male-key": "maleKey",
  "x-female-key": "femaleKey",
  time: "timeSignature",
  tempo: "tempo",
  capo: "capo",
  "x-tags": "tags",
  "x-app-id": "appId",
  "x-conflict-of": "conflictOf",
};

const START_SECTION = /^(?:start_of_|soc$|sov$)(chorus|verse|bridge|tab|grid)?/;
const END_SECTION = /^(?:end_of_|eoc$|eov$)(chorus|verse|bridge|tab|grid)?/;

export function emptyMetadata(): SongMetadata {
  return {
    title: t("song.untitled"),
    subtitle: "",
    artist: "",
    composer: "",
    lyricist: "",
    arranger: "",
    key: "C",
    originalKey: "C",
    maleKey: "",
    femaleKey: "",
    timeSignature: "4/4",
    tempo: 80,
    capo: 0,
    tags: [],
    appId: crypto.randomUUID(),
    conflictOf: "",
  };
}

export function parseChord(raw: string): ChordSymbol | null {
  const normalized = raw.trim().split("♯").join("#").split("♭").join("b");
  const match = normalized.match(/^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/i);
  if (!match) return null;
  return {
    raw,
    root: match[1].toUpperCase(),
    accidental: match[2] as Accidental,
    suffix: match[3],
    bass: match[4]
      ? { root: match[4].toUpperCase(), accidental: match[5] as Accidental }
      : undefined,
  };
}

export function parseInline(raw: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /\[([^\]]+)]/g;
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(raw))) {
    if (match.index > cursor) tokens.push({ type: "text", value: raw.slice(cursor, match.index) });
    tokens.push({ type: "chord", value: match[1], chord: parseChord(match[1]) });
    cursor = match.index + match[0].length;
  }
  if (cursor < raw.length) tokens.push({ type: "text", value: raw.slice(cursor) });
  if (!tokens.length) tokens.push({ type: "text", value: raw });
  return tokens;
}

export function parseChordPro(source: string, revision = 0): SongDocument {
  const metadata = emptyMetadata();
  const blocks: SongBlock[] = [];
  const errors: SongDocument["errors"] = [];
  // Tuning down is stored in {x-tune-down}, which wins over {capo}; {capo} carries the equivalent
  // fret (12 - n) so other ChordPro apps still derive the same chord shapes and key.
  let capo = 0;
  let tuneDown = 0;
  const lines = source.split("\r\n").join("\n").split("\n");

  lines.forEach((raw, index) => {
    if (!raw.trim()) {
      blocks.push({ type: "blank", raw });
      return;
    }
    if (/^#/.test(raw.trim())) {
      blocks.push({ type: "comment", raw, value: raw.trim().slice(1).trim() });
      return;
    }
    const directive = raw.trim().match(/^\{([^}:]+)(?::\s*([^}]*))?}$/);
    if (directive) {
      const name = directive[1].trim().toLowerCase();
      const value = (directive[2] ?? "").trim();
      const start = name.match(START_SECTION);
      const end = name.match(END_SECTION);
      if (start) {
        blocks.push({ type: "section-start", raw, kind: start[1] || name, label: value });
      } else if (end) {
        blocks.push({ type: "section-end", raw, kind: end[1] || name });
      } else {
        blocks.push({ type: "directive", raw, name, value });
      }
      const field = META_NAMES[name];
      if (field === "tags") metadata.tags = value.split(",").map((tag) => tag.trim()).filter(Boolean);
      else if (field === "tempo") metadata.tempo = Number.isFinite(Number(value)) ? Number(value) : null;
      else if (field === "capo") capo = clampCapo(Number(value));
      else if (name === "x-tune-down") tuneDown = Math.min(2, Math.max(0, Math.round(Number(value)) || 0));
      else if (field) (metadata[field] as string) = value;
      return;
    }
    if (raw.includes("{") || raw.includes("}")) {
      errors.push({ line: index + 1, severity: "warning", code: "parse.unknownDirective", message: t("parse.unknownDirective") });
    }
    const tokens = parseInline(raw);
    tokens.forEach((token) => {
      if (token.type === "chord" && !token.chord) {
        errors.push({ line: index + 1, severity: "warning", code: "parse.unknownChord", params: { chord: token.value }, message: t("parse.unknownChord", { chord: token.value }) });
      }
    });
    blocks.push({ type: "line", raw, tokens });
  });

  metadata.capo = tuneDown ? -tuneDown : capo;
  const conflict = findCapoConflict(blocks);
  if (conflict) {
    const params = { capo: conflict.capo, tuneDown: conflict.tuneDown, label: capoLabel(-conflict.tuneDown), equivalent: equivalentCapo(-conflict.tuneDown) };
    errors.push({ line: conflict.line, severity: "warning", code: "parse.capoConflict", params, message: t("parse.capoConflict", params) });
  }
  return { metadata, blocks, source, revision, errors };
}

export function serializeDocument(document: SongDocument): string {
  return document.blocks.map((block) => {
    if (block.type === "line") {
      return block.tokens.map((token) => token.type === "chord" ? `[${token.value}]` : token.value).join("");
    }
    return block.raw;
  }).join("\n");
}

export interface CapoConflict {
  capo: number;
  tuneDown: number;
  /** 1-based line of the {capo} directive. */
  line: number;
}

/** {x-tune-down} whose {capo} no longer matches it, e.g. another ChordPro app changed only the capo. */
export function capoConflict(document: SongDocument): CapoConflict | null {
  return findCapoConflict(document.blocks);
}

function findCapoConflict(blocks: SongBlock[]): CapoConflict | null {
  let capo: number | null = null;
  let tuneDown = 0;
  let line = 0;
  blocks.forEach((block, index) => {
    if (block.type !== "directive") return;
    if (block.name === "capo") { capo = clampCapo(Number(block.value)); line = index + 1; }
    if (block.name === "x-tune-down") tuneDown = Math.min(2, Math.max(0, Math.round(Number(block.value)) || 0));
  });
  if (!tuneDown || capo === null || capo === equivalentCapo(-tuneDown)) return null;
  return { capo, tuneDown, line };
}

/** Settles a capo conflict by keeping the tune-down (rewriting {capo}) or keeping {capo} (dropping {x-tune-down}). */
export function resolveCapoConflict(source: string, keep: "tune-down" | "capo"): string {
  const conflict = capoConflict(parseChordPro(source));
  if (!conflict) return source;
  return keep === "tune-down"
    ? source.replace(/^\{capo:\s*[^}]*}$/im, `{capo: ${equivalentCapo(-conflict.tuneDown)}}`)
    : source.replace(/^\{x-tune-down:\s*[^}]*}\n?/im, "");
}

export function updateMetadata(source: string, metadata: SongMetadata): string {
  // Leave the capo lines alone unless the capo itself changed, so an unresolved conflict is never rewritten silently.
  const capoChanged = parseChordPro(source).metadata.capo !== metadata.capo;
  const values: [string, string][] = [
    ["title", metadata.title], ["subtitle", metadata.subtitle], ["artist", metadata.artist],
    ["composer", metadata.composer], ["lyricist", metadata.lyricist], ["arranger", metadata.arranger],
    ["key", metadata.key], ["original_key", metadata.originalKey], ["x-male-key", metadata.maleKey], ["x-female-key", metadata.femaleKey],
    ["time", metadata.timeSignature],
    ["tempo", metadata.tempo?.toString() ?? ""], ["capo", equivalentCapo(metadata.capo).toString()],
    ["x-tune-down", metadata.capo < 0 ? String(-metadata.capo) : ""],
    ["x-tags", metadata.tags.join(",")], ["x-app-id", metadata.appId],
  ];
  let next = source;
  for (const [name, value] of values) {
    if (!capoChanged && (name === "capo" || name === "x-tune-down")) continue;
    const pattern = new RegExp(`^\\{${name}:\\s*[^}]*}$`, "im");
    // Drop {x-tune-down} entirely when not tuned down rather than leaving an empty directive.
    if (!value && name === "x-tune-down") next = next.replace(new RegExp(`^\\{${name}:\\s*[^}]*}\\n?`, "im"), "");
    else if (pattern.test(next)) next = next.replace(pattern, `{${name}: ${value}}`);
    else if (value) next = `{${name}: ${value}}\n${next}`;
  }
  return next;
}

export function createSongSource(partial: Partial<SongMetadata> = {}): string {
  const metadata = { ...emptyMetadata(), ...partial };
  return `{title: ${metadata.title}}\n{artist: ${metadata.artist}}\n{key: ${metadata.key}}\n{original_key: ${metadata.originalKey}}\n{tempo: ${metadata.tempo}}\n{time: ${metadata.timeSignature}}\n{capo: ${metadata.capo}}\n{x-app-id: ${metadata.appId}}\n{x-tags: ${metadata.tags.join(",")}}\n\n{start_of_verse: ${t("template.verse")}}\n${t("template.lyric")}\n{end_of_verse}\n`;
}
