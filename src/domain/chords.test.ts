import { describe, expect, it } from "vitest";
import { BUILTIN_VOICINGS, findVoicing, findVoicings } from "./chords";
import type { ChordVoicing } from "./types";

const GUITAR_OPEN = [4, 9, 2, 7, 11, 4];
const UKULELE_OPEN = [7, 0, 4, 9];

function absolute(voicing: ChordVoicing): number[] {
  return voicing.frets.map((fret) => fret > 0 ? fret + voicing.baseFret - 1 : fret);
}

function pitches(voicing: ChordVoicing): number[] {
  const open = voicing.instrument === "guitar" ? GUITAR_OPEN : UKULELE_OPEN;
  return absolute(voicing).flatMap((fret, string) => fret < 0 ? [] : [(open[string] + fret) % 12]);
}

describe("findVoicing", () => {
  it("looks up voicings for the chosen instrument", () => {
    expect(findVoicing("C")?.frets).toEqual([-1, 3, 2, 0, 1, 0]);
    expect(findVoicing("C", "ukulele")?.frets).toEqual([0, 0, 0, 3]);
  });

  it("matches every voicing to its tuning", () => {
    for (const voicing of BUILTIN_VOICINGS) {
      expect(voicing.frets).toHaveLength(voicing.tuning.length);
      expect(voicing.fingers).toHaveLength(voicing.tuning.length);
    }
  });

  it("prefers the curated shape under any spelling of the chord", () => {
    expect(findVoicing("A#")?.frets).toEqual(findVoicing("Bb")?.frets);
    expect(findVoicing("A#")?.chord).toBe("A#");
  });

  it("generates chords that have no curated shape", () => {
    expect(absolute(findVoicing("Cadd9", "ukulele")!)).toEqual([0, 2, 0, 3]);
    expect(absolute(findVoicing("F#m")!)).toEqual([2, 4, 4, 2, 2, 2]);
    expect(findVoicing("F#m")?.barres).toEqual([2]);
    expect(absolute(findVoicing("B", "ukulele")!)).toEqual([4, 3, 2, 2]);
  });

  it("offers alternative shapes, including an easier subset of a barre chord", () => {
    expect(findVoicings("F").map(absolute)).toContainEqual([-1, -1, 3, 2, 1, 1]);
  });

  it("puts the slash bass on the lowest guitar string", () => {
    expect(absolute(findVoicing("D/F#")!)).toEqual([2, 0, 0, 2, 3, 2]);
    for (const voicing of findVoicings("C/G")) expect(pitches(voicing)[0]).toBe(7);
  });

  it("only produces playable shapes made of chord tones", () => {
    const chordTones: Record<string, number[]> = { Cmaj7: [0, 4, 7, 11], Ebm7: [3, 6, 10, 1], G7sus4: [7, 0, 2, 5], "Bm7b5": [11, 2, 5, 9], Faug: [5, 9, 1] };
    for (const instrument of ["guitar", "ukulele"] as const) {
      for (const [chord, tones] of Object.entries(chordTones)) {
        const voicings = findVoicings(chord, instrument);
        expect(voicings.length).toBeGreaterThan(1);
        for (const voicing of voicings) {
          expect(pitches(voicing).every((pitch) => tones.includes(pitch))).toBe(true);
          const fretted = absolute(voicing).filter((fret) => fret > 0);
          if (fretted.length) expect(Math.max(...fretted) - Math.min(...fretted)).toBeLessThanOrEqual(3);
          expect(Math.max(...voicing.fingers)).toBeLessThanOrEqual(4);
          expect(Math.max(...voicing.frets)).toBeLessThanOrEqual(5);
        }
      }
    }
  });

  it("covers common qualities for every root", () => {
    const roots = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
    const suffixes = ["", "m", "7", "maj7", "m7", "sus4", "dim", "aug", "6", "9", "add9"];
    for (const instrument of ["guitar", "ukulele"] as const) {
      for (const root of roots) for (const suffix of suffixes) expect(findVoicing(`${root}${suffix}`, instrument), `${instrument} ${root}${suffix}`).toBeDefined();
    }
  });
});
