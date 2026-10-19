import { parseChord } from "./chordpro";

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const PITCH: Record<string, number> = Object.fromEntries([
  ...SHARPS.map((note, index) => [note, index]),
  ...FLATS.map((note, index) => [note, index]),
]);

/**
 * Key the song sounds in. Written chords are the shapes for the song's own {capo} (ChordPro convention),
 * so they sound `songCapo` semitones above {key}; `transpose` moves that sounding key.
 */
export function soundingKey(key: string, songCapo: number, transpose: number): string {
  return keyAt(key, transpose + songCapo);
}

/** Semitones from the written chords to the shapes to fret with `capo` while sounding `transpose` away from the song. */
export function shapeShift(songCapo: number, transpose: number, capo: number): number {
  return transpose + songCapo - capo;
}

/** Pitch class (0 = C) of a note name such as "F#" or "Bb". */
export function notePitch(note: string): number | undefined {
  return PITCH[note];
}

export const ALL_KEYS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

const FLAT_KEYS = new Set(["F", "Bb", "Eb", "Ab", "Db", "Gb", "Cm", "Dm", "Fm", "Gm", "Bbm", "Ebm"]);

export function transposeChord(value: string, semitones: number, targetKey = "C"): string {
  const chord = parseChord(value);
  if (!chord) return value;
  const scale = FLAT_KEYS.has(targetKey.replace(/\s/g, "")) || targetKey.includes("b") ? FLATS : SHARPS;
  const note = `${chord.root}${chord.accidental}`;
  const rootIndex = PITCH[note];
  if (rootIndex === undefined) return value;
  const root = scale[(rootIndex + semitones + 120) % 12];
  let bass = "";
  if (chord.bass) {
    const bassIndex = PITCH[`${chord.bass.root}${chord.bass.accidental}`];
    if (bassIndex !== undefined) bass = `/${scale[(bassIndex + semitones + 120) % 12]}`;
  }
  return `${root}${chord.suffix}${bass}`;
}

export function transposeSource(source: string, semitones: number, targetKey = "C"): string {
  return source.replace(/\[([^\]]+)]/g, (_, chord: string) => `[${transposeChord(chord, semitones, targetKey)}]`);
}

export function pitchDistance(from: string, to: string): number {
  const a = parseChord(from);
  const b = parseChord(to);
  if (!a || !b) return 0;
  const fromPitch = PITCH[`${a.root}${a.accidental}`];
  const toPitch = PITCH[`${b.root}${b.accidental}`];
  if (fromPitch === undefined || toPitch === undefined) return 0;
  const distance = (toPitch - fromPitch + 12) % 12;
  return distance > 6 ? distance - 12 : distance;
}

export function chordToDegree(chordName: string, key: string): string {
  const chord = parseChord(chordName);
  const tonic = parseChord(key);
  if (!chord || !tonic) return chordName;
  const interval = (PITCH[`${chord.root}${chord.accidental}`] - PITCH[`${tonic.root}${tonic.accidental}`] + 12) % 12;
  const degree = ["1", "♭2", "2", "♭3", "3", "4", "♯4", "5", "♭6", "6", "♭7", "7"][interval];
  return `${degree}${chord.suffix}${chord.bass ? "/…" : ""}`;
}

/** Shifts a key by semitones and spells it with the same names as ALL_KEYS, keeping any minor suffix. */
export function keyAt(key: string, semitones: number): string {
  const chord = parseChord(key);
  const pitch = chord ? PITCH[`${chord.root}${chord.accidental}`] : undefined;
  if (!chord || pitch === undefined) return key;
  return `${ALL_KEYS[(pitch + semitones + 120) % 12]}${chord.suffix}`;
}
