import type { ChordVoicing } from "./types";

const TUNING = ["E", "A", "D", "G", "B", "E"];

export const BUILTIN_VOICINGS: ChordVoicing[] = [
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
].map(([chord, baseFret, frets, fingers], index) => ({
  id: `builtin-${index}`,
  chord: chord as string,
  name: `${chord} 開放把位`,
  tuning: TUNING,
  baseFret: baseFret as number,
  frets: frets as number[],
  fingers: fingers as number[],
  builtin: true,
}));

export function findVoicing(chord: string): ChordVoicing | undefined {
  return BUILTIN_VOICINGS.find((item) => item.chord === chord)
    ?? BUILTIN_VOICINGS.find((item) => item.chord === chord.replace(/maj7|m7|sus\d?|add\d+|7/g, (part) => part.startsWith("m") ? "m" : ""));
}
