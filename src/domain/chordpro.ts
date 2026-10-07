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
};

const START_SECTION = /^(?:start_of_|soc$|sov$)(chorus|verse|bridge|tab|grid)?/;
const END_SECTION = /^(?:end_of_|eoc$|eov$)(chorus|verse|bridge|tab|grid)?/;

export function emptyMetadata(): SongMetadata {
  return {
    title: "未命名曲譜",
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
      else if (field === "capo") metadata.capo = Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
      else if (field) (metadata[field] as string) = value;
      return;
    }
    if (raw.includes("{") || raw.includes("}")) {
      errors.push({ line: index + 1, severity: "warning", message: "無法辨識的指令，已保留原文" });
    }
    const tokens = parseInline(raw);
    tokens.forEach((token) => {
      if (token.type === "chord" && !token.chord) {
        errors.push({ line: index + 1, severity: "warning", message: `無法辨識和弦：${token.value}` });
      }
    });
    blocks.push({ type: "line", raw, tokens });
  });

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

export function updateMetadata(source: string, metadata: SongMetadata): string {
  const values: [string, string][] = [
    ["title", metadata.title], ["subtitle", metadata.subtitle], ["artist", metadata.artist],
    ["composer", metadata.composer], ["lyricist", metadata.lyricist], ["arranger", metadata.arranger],
    ["key", metadata.key], ["original_key", metadata.originalKey], ["x-male-key", metadata.maleKey], ["x-female-key", metadata.femaleKey],
    ["time", metadata.timeSignature],
    ["tempo", metadata.tempo?.toString() ?? ""], ["capo", metadata.capo.toString()],
    ["x-tags", metadata.tags.join(",")], ["x-app-id", metadata.appId],
  ];
  let next = source;
  for (const [name, value] of values) {
    const pattern = new RegExp(`^\\{${name}:\\s*[^}]*}$`, "im");
    if (pattern.test(next)) next = next.replace(pattern, `{${name}: ${value}}`);
    else if (value) next = `{${name}: ${value}}\n${next}`;
  }
  return next;
}

export function createSongSource(partial: Partial<SongMetadata> = {}): string {
  const metadata = { ...emptyMetadata(), ...partial };
  return `{title: ${metadata.title}}\n{artist: ${metadata.artist}}\n{key: ${metadata.key}}\n{original_key: ${metadata.originalKey}}\n{tempo: ${metadata.tempo}}\n{time: ${metadata.timeSignature}}\n{capo: ${metadata.capo}}\n{x-app-id: ${metadata.appId}}\n{x-tags: ${metadata.tags.join(",")}}\n\n{start_of_verse: 主歌}\n在[C]這裡開始輸入歌詞\n{end_of_verse}\n`;
}
