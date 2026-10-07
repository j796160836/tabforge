import type { Instrument } from "./types";

/** A playable shape in absolute frets (-1 muted, 0 open), one entry per string from the lowest string. */
export interface GeneratedShape {
  frets: number[];
  fingers: number[];
  /** Fret held by a first-finger barre, if any. */
  barre?: number;
  /** Fingers needed, counting a barre once. */
  fingerCount: number;
  score: number;
}

/** Open-string pitch classes, listed in the same string order as the tunings in chords.ts. */
const OPEN_PITCHES: Record<Instrument, number[]> = {
  guitar: [4, 9, 2, 7, 11, 4],
  ukulele: [7, 0, 4, 9],
};

interface Quality {
  /** Semitones above the root. */
  intervals: number[];
  /** Intervals that may be left out when the hand or the strings run out. */
  optional?: number[];
}

const QUALITIES: Record<string, Quality> = {
  "": { intervals: [0, 4, 7] },
  m: { intervals: [0, 3, 7] },
  "5": { intervals: [0, 7] },
  "7": { intervals: [0, 4, 7, 10], optional: [7] },
  maj7: { intervals: [0, 4, 7, 11], optional: [7] },
  m7: { intervals: [0, 3, 7, 10], optional: [7] },
  mmaj7: { intervals: [0, 3, 7, 11], optional: [7] },
  "6": { intervals: [0, 4, 7, 9], optional: [7] },
  m6: { intervals: [0, 3, 7, 9], optional: [7] },
  "69": { intervals: [0, 4, 7, 9, 2], optional: [7] },
  "9": { intervals: [0, 4, 7, 10, 2], optional: [7] },
  m9: { intervals: [0, 3, 7, 10, 2], optional: [7] },
  maj9: { intervals: [0, 4, 7, 11, 2], optional: [7] },
  add9: { intervals: [0, 4, 7, 2], optional: [7] },
  madd9: { intervals: [0, 3, 7, 2], optional: [7] },
  "11": { intervals: [0, 7, 10, 2, 5], optional: [7, 2] },
  m11: { intervals: [0, 3, 7, 10, 5], optional: [7] },
  "13": { intervals: [0, 4, 7, 10, 9], optional: [7] },
  sus2: { intervals: [0, 2, 7] },
  sus4: { intervals: [0, 5, 7] },
  "7sus4": { intervals: [0, 5, 7, 10], optional: [7] },
  dim: { intervals: [0, 3, 6] },
  dim7: { intervals: [0, 3, 6, 9] },
  m7b5: { intervals: [0, 3, 6, 10] },
  aug: { intervals: [0, 4, 8] },
  "7#5": { intervals: [0, 4, 8, 10] },
  "7b9": { intervals: [0, 4, 7, 10, 1], optional: [7] },
  "7#9": { intervals: [0, 4, 7, 10, 3], optional: [7] },
};

const ALIASES: Record<string, string> = {
  M: "", maj: "", major: "",
  min: "m", minor: "m", "-": "m",
  dom7: "7",
  M7: "maj7", ma7: "maj7", j7: "maj7", "Δ": "maj7", "Δ7": "maj7",
  min7: "m7", "-7": "m7",
  mM7: "mmaj7", minmaj7: "mmaj7", "-maj7": "mmaj7", "mΔ7": "mmaj7",
  min6: "m6", "-6": "m6",
  M9: "maj9", "Δ9": "maj9",
  min9: "m9", "-9": "m9",
  add2: "add9", "2": "sus2",
  madd2: "madd9", minadd9: "madd9",
  sus: "sus4", "4": "sus4",
  "7sus": "7sus4",
  o: "dim", "°": "dim",
  o7: "dim7", "°7": "dim7",
  "ø": "m7b5", "ø7": "m7b5", "m7-5": "m7b5", min7b5: "m7b5",
  "+": "aug",
  "+7": "7#5", aug7: "7#5", "7+5": "7#5", "7+": "7#5",
  "7-9": "7b9", "7+9": "7#9",
};

/** Maps a chord suffix such as "maj7", "M7" or "m(maj7)" to its quality key, or undefined if unknown. */
export function chordQuality(suffix: string): string | undefined {
  const normalized = suffix.replace(/[()\s]/g, "");
  if (normalized in QUALITIES) return normalized;
  return ALIASES[normalized];
}

const MAX_SPAN = 3; // fretted notes may cover at most four frets
const HIGHEST_POSITION = 12;
const MAX_SHAPES = 6;

/**
 * Searches the fretboard for playable voicings of a chord, best first.
 * Guitar voicings put the root (or the slash bass) on the lowest sounding string;
 * ukulele voicings sound all four strings, since its re-entrant tuning has no real bass string.
 */
export function generateShapes(instrument: Instrument, root: number, quality: string, bass?: number): GeneratedShape[] {
  const tuning = OPEN_PITCHES[instrument];
  const strings = tuning.length;
  const spec = QUALITIES[quality];
  if (!spec) return [];
  const tones = new Set(spec.intervals.map((interval) => (root + interval) % 12));
  const optional = new Set((spec.optional ?? []).map((interval) => (root + interval) % 12));
  const bassNote = instrument === "guitar" ? bass ?? root : undefined;
  if (bassNote !== undefined) { tones.add(bassNote); optional.delete(bassNote); }
  let required = [...tones].filter((pitch) => !optional.has(pitch));
  // Four strings cannot hold a five-note chord: the root is the conventional note to drop.
  if (required.length > strings || (instrument === "ukulele" && tones.size > strings)) {
    optional.add(root);
    required = required.filter((pitch) => pitch !== root);
  }
  if (required.length > strings) return [];
  const minPlayed = instrument === "ukulele" ? strings : quality === "5" ? 3 : 4;

  const found = new Map<string, GeneratedShape>();
  for (let start = 1; start <= HIGHEST_POSITION; start++) {
    const options = tuning.map((open) => {
      const choices = [-1];
      for (const fret of [0, ...Array.from({ length: MAX_SPAN + 1 }, (_, index) => start + index)]) {
        if (tones.has((open + fret) % 12)) choices.push(fret);
      }
      return choices;
    });
    const frets: number[] = [];
    const walk = (string: number) => {
      if (string === strings) {
        const key = frets.join(",");
        if (found.has(key)) return;
        const shape = evaluate([...frets]);
        if (shape) found.set(key, shape);
        return;
      }
      for (const fret of options[string]) { frets.push(fret); walk(string + 1); frets.pop(); }
    };
    walk(0);
  }

  function evaluate(frets: number[]): GeneratedShape | null {
    const played = frets.flatMap((fret, string) => fret >= 0 ? [string] : []);
    if (played.length < minPlayed) return null;
    const pitches = played.map((string) => (tuning[string] + frets[string]) % 12);
    if (!required.every((pitch) => pitches.includes(pitch))) return null;
    if (bassNote !== undefined && pitches[0] !== bassNote) return null;

    const fretted = played.filter((string) => frets[string] > 0);
    const fretValues = fretted.map((string) => frets[string]);
    const lowest = fretted.length ? Math.min(...fretValues) : 0;
    const highest = fretted.length ? Math.max(...fretValues) : 0;
    if (highest - lowest > MAX_SPAN) return null;

    const first = played[0];
    const last = played[played.length - 1];
    const innerMutes = last - first + 1 - played.length;
    if (innerMutes > 1) return null;

    // A first-finger barre must lie across fretted strings only: an open or muted string under it would be stopped.
    const atLowest = fretted.filter((string) => frets[string] === lowest);
    let barre: number | undefined;
    if (atLowest.length >= 2) {
      const from = atLowest[0];
      const to = atLowest[atLowest.length - 1];
      const coverable = frets.slice(from, to + 1).every((fret) => fret >= lowest);
      // Two notes only warrant a barre when they are adjacent top strings, as in a small F (xx3211).
      const topPair = atLowest.length === 2 && to - from === 1 && to === played[played.length - 1];
      if (coverable && (fretted.length > 4 || atLowest.length >= 3 || topPair)) barre = lowest;
    }
    const others = barre === undefined ? fretted : fretted.filter((string) => frets[string] > lowest);
    const fingerCount = others.length + (barre === undefined ? 0 : 1);
    if (fingerCount > 4) return null;

    const fingers = frets.map(() => 0);
    let finger = 0;
    if (barre !== undefined) { atLowest.forEach((string) => { fingers[string] = 1; }); finger = 1; }
    const ordered = [...others].sort((a, b) => frets[a] - frets[b] || a - b);
    ordered.forEach((string, index) => {
      const remaining = ordered.length - index - 1;
      // Prefer one finger per fret, but never run out of fingers for the notes still to place.
      finger = Math.max(finger + 1, Math.min(frets[string] - lowest + 1, 4 - remaining));
      fingers[string] = finger;
    });

    const opens = played.length - fretted.length;
    const missingOptional = [...optional].filter((pitch) => !pitches.includes(pitch)).length;
    const span = highest - lowest;
    let score = lowest * 1.2 + span * .6 + (span === MAX_SPAN ? 1.5 : 0) + fingerCount * .4
      + (barre === undefined ? 0 : 1)
      + first * 1.2 + (strings - 1 - last) * (quality === "5" ? .5 : 4) + innerMutes * 5
      + missingOptional * 2;
    if (lowest <= 3 && span < MAX_SPAN) score -= opens * .3;
    else if (opens) score += 1.5; // open strings against a stretch or a high position are rarely what's wanted
    return { frets, fingers, barre, fingerCount, score };
  }

  // Keep the best shape and drop later ones that merely mute strings of an already listed shape
  // without making it any easier to hold.
  const ranked = [...found.values()].sort((a, b) => a.score - b.score);
  const chosen: GeneratedShape[] = [];
  for (const shape of ranked) {
    const covered = chosen.some((kept) => shape.fingerCount >= kept.fingerCount
      && shape.frets.every((fret, string) => fret < 0 || kept.frets[string] === fret));
    if (!covered) chosen.push(shape);
    if (chosen.length === MAX_SHAPES) break;
  }
  return chosen;
}
