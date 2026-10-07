import type { ChordVoicing, Instrument } from "./types";

const TUNINGS: Record<Instrument, string[]> = {
  guitar: ["E", "A", "D", "G", "B", "E"],
  ukulele: ["G", "C", "E", "A"],
};

const INSTRUMENT_NAMES: Record<Instrument, string> = { guitar: "吉他", ukulele: "烏克麗麗" };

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
    name: `${chord} ${INSTRUMENT_NAMES[instrument]}開放把位`,
    tuning: TUNINGS[instrument],
    baseFret,
    frets,
    fingers,
    builtin: true,
  }));
}

export const BUILTIN_VOICINGS: ChordVoicing[] = [...toVoicings("guitar", GUITAR), ...toVoicings("ukulele", UKULELE)];

export function findVoicing(chord: string, instrument: Instrument = "guitar"): ChordVoicing | undefined {
  const voicings = BUILTIN_VOICINGS.filter((item) => item.instrument === instrument);
  return voicings.find((item) => item.chord === chord)
    ?? voicings.find((item) => item.chord === chord.replace(/maj7|m7|sus\d?|add\d+|7/g, (part) => part.startsWith("m") ? "m" : ""));
}
