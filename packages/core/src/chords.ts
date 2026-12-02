import { parseChord } from "./chordpro";
import { t } from "./i18n";
import { notePitch } from "./transpose";
import type { ChordVoicing, Instrument } from "./types";
import { chordQuality, generateShapes } from "./voicings";

const TUNINGS: Record<Instrument, string[]> = {
  guitar: ["E", "A", "D", "G", "B", "E"],
  ukulele: ["G", "C", "E", "A"],
};

/** Instrument name in the current UI language. */
export function instrumentName(instrument: Instrument): string {
  return t(instrument === "ukulele" ? "instrument.ukulele" : "instrument.guitar");
}

/** Display name of a voicing in the current UI language, e.g. "C, Guitar open position". */
export function voicingName(voicing: Pick<ChordVoicing, "id" | "chord" | "instrument" | "baseFret">): string {
  const params = { chord: voicing.chord, instrument: instrumentName(voicing.instrument), fret: voicing.baseFret };
  return voicing.id.startsWith("builtin-") || voicing.baseFret === 1 ? t("voicing.open", params) : t("voicing.fret", params);
}

// [chord, baseFret, frets relative to baseFret (-1 muted), fingers]
type VoicingRow = [string, number, number[], number[]];

const GUITAR: VoicingRow[] = [
  ["C", 1, [-1, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]],
  ["D", 1, [-1, -1, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]],
  ["Dm", 1, [-1, -1, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]],
  ["E", 1, [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]],
  ["Em", 1, [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]],
  ["F", 1, [1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1]],
  ["G", 1, [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]],
  ["A", 1, [-1, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]],
  ["Am", 1, [-1, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]],
  ["Bm", 2, [-1, 1, 3, 3, 2, 1], [0, 1, 3, 4, 2, 1]],
  ["C7", 1, [-1, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]],
  ["D7", 1, [-1, -1, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]],
  ["E7", 1, [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]],
  ["G7", 1, [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]],
  ["A7", 1, [-1, 0, 2, 0, 2, 0], [0, 0, 1, 0, 2, 0]],
  ["Em7", 1, [0, 2, 0, 0, 0, 0], [0, 2, 0, 0, 0, 0]],
  ["Dm7", 1, [-1, -1, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1]],
  ["Am7", 1, [-1, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0]],
  ["Bb", 1, [-1, 1, 3, 3, 3, 1], [0, 1, 2, 3, 4, 1]],
];

// Standard GCEA tuning, strings listed G C E A.
const UKULELE: VoicingRow[] = [
  ["C", 1, [0, 0, 0, 3], [0, 0, 0, 3]],
  ["Cm", 1, [0, 3, 3, 3], [0, 1, 2, 3]],
  ["C7", 1, [0, 0, 0, 1], [0, 0, 0, 1]],
  ["D", 1, [2, 2, 2, 0], [1, 2, 3, 0]],
  ["Dm", 1, [2, 2, 1, 0], [2, 3, 1, 0]],
  ["D7", 1, [2, 2, 2, 3], [1, 1, 1, 2]],
  ["Dm7", 1, [2, 2, 1, 3], [2, 3, 1, 4]],
  ["E", 1, [1, 4, 0, 2], [1, 4, 0, 2]],
  ["Em", 1, [0, 4, 3, 2], [0, 3, 2, 1]],
  ["E7", 1, [1, 2, 0, 2], [1, 2, 0, 3]],
  ["Em7", 1, [0, 2, 0, 2], [0, 1, 0, 2]],
  ["F", 1, [2, 0, 1, 0], [2, 0, 1, 0]],
  ["Fm", 1, [1, 0, 1, 3], [1, 0, 2, 4]],
  ["G", 1, [0, 2, 3, 2], [0, 1, 3, 2]],
  ["G7", 1, [0, 2, 1, 2], [0, 2, 1, 3]],
  ["A", 1, [2, 1, 0, 0], [2, 1, 0, 0]],
  ["Am", 1, [2, 0, 0, 0], [2, 0, 0, 0]],
  ["A7", 1, [0, 1, 0, 0], [0, 1, 0, 0]],
  ["Am7", 1, [0, 0, 0, 0], [0, 0, 0, 0]],
  ["Bb", 1, [3, 2, 1, 1], [3, 2, 1, 1]],
  ["Bm", 2, [3, 1, 1, 1], [3, 1, 1, 1]],
  ["Bm7", 1, [2, 2, 2, 2], [1, 1, 1, 1]],
];

function toVoicings(instrument: Instrument, rows: VoicingRow[]): ChordVoicing[] {
  return rows.map(([chord, baseFret, frets, fingers]) => ({
    id: `builtin-${instrument}-${chord}`,
    instrument,
    chord,
    name: "",
    tuning: TUNINGS[instrument],
    baseFret,
    frets,
    fingers,
    builtin: true,
  }));
}

export const BUILTIN_VOICINGS: ChordVoicing[] = [...toVoicings("guitar", GUITAR), ...toVoicings("ukulele", UKULELE)].map((voicing) => ({ ...voicing, name: voicingName(voicing) }));

const cache = new Map<string, ChordVoicing[]>();

/** Absolute frets of a voicing, so curated and generated shapes can be compared. */
function absoluteFrets(voicing: ChordVoicing): number[] {
  return voicing.frets.map((fret) => fret > 0 ? fret + voicing.baseFret - 1 : fret);
}

/** Root pitch, quality key and slash bass of a chord name; unknown suffixes fall back to the plain triad. */
function chordParts(chord: string): { root: number; quality: string; bass?: number } | undefined {
  const parsed = parseChord(chord);
  if (!parsed) return undefined;
  const root = notePitch(`${parsed.root}${parsed.accidental}`);
  if (root === undefined) return undefined;
  const quality = chordQuality(parsed.suffix) ?? (/^m(?!aj)/.test(parsed.suffix) ? "m" : "");
  const bass = parsed.bass ? notePitch(`${parsed.bass.root}${parsed.bass.accidental}`) : undefined;
  return { root, quality, bass: bass === root ? undefined : bass };
}

/**
 * Every known voicing of a chord, preferred first: the curated open shape when there is one,
 * then shapes found by searching the fretboard.
 */
export function findVoicings(chord: string, instrument: Instrument = "guitar"): ChordVoicing[] {
  const cacheKey = `${instrument}:${chord}`;
  const cached = cache.get(cacheKey);
  if (cached) return withNames(cached);
  const parts = chordParts(chord);
  if (!parts) return [];
  // The ukulele has no bass string to carry a slash note, so it plays the chord itself.
  const bass = instrument === "guitar" ? parts.bass : undefined;
  const curated = bass === undefined
    ? BUILTIN_VOICINGS.filter((item) => {
      const other = item.instrument === instrument ? chordParts(item.chord) : undefined;
      return other?.root === parts.root && other.quality === parts.quality && other.bass === undefined;
    }).map((item) => ({ ...item, chord }))
    : [];
  const taken = new Set(curated.map((item) => absoluteFrets(item).join(",")));
  const generated = generateShapes(instrument, parts.root, parts.quality, bass)
    .filter((shape) => !taken.has(shape.frets.join(",")))
    .map((shape, index): ChordVoicing => {
      const fretted = shape.frets.filter((fret) => fret > 0);
      const lowest = fretted.length ? Math.min(...fretted) : 0;
      const highest = fretted.length ? Math.max(...fretted) : 0;
      const baseFret = highest <= 5 ? 1 : lowest;
      const shift = baseFret - 1;
      return {
        id: `generated-${instrument}-${chord}-${index}`,
        instrument,
        chord,
        name: "",
        tuning: TUNINGS[instrument],
        baseFret,
        frets: shape.frets.map((fret) => fret > 0 ? fret - shift : fret),
        fingers: shape.fingers,
        barres: shape.barre === undefined ? undefined : [shape.barre - shift],
        builtin: true,
      };
    });
  const voicings = [...curated, ...generated];
  cache.set(cacheKey, voicings);
  return withNames(voicings);
}

// Names are filled per call, not cached, so they follow the current UI language.
function withNames(voicings: ChordVoicing[]): ChordVoicing[] {
  return voicings.map((voicing) => ({ ...voicing, name: voicingName(voicing) }));
}

export function findVoicing(chord: string, instrument: Instrument = "guitar"): ChordVoicing | undefined {
  return findVoicings(chord, instrument)[0];
}
