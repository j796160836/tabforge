import { describe, expect, it } from "vitest";
import { parseChord, parseChordPro, serializeDocument, updateMetadata } from "./chordpro";
import { chordToDegree, pitchDistance, transposeChord, transposeSource } from "./transpose";

describe("ChordPro parser", () => {
  it("parses metadata, sections and inline chords", () => {
    const source = "{title: 測試}\n{key: C}\n{x-foreign: keep}\n{start_of_verse: 主歌}\n這是[C#m7/G#]歌詞\n{end_of_verse}";
    const document = parseChordPro(source);
    expect(document.metadata.title).toBe("測試");
    expect(document.blocks.some((block) => block.type === "section-start")).toBe(true);
    const line = document.blocks.find((block) => block.type === "line");
    expect(line?.type === "line" && line.tokens.some((token) => token.type === "chord" && token.chord?.bass?.root === "G")).toBe(true);
    expect(serializeDocument(document)).toBe(source);
  });

  it("preserves unknown directives when metadata changes", () => {
    const source = "{title: 舊標題}\n{x-foreign: keep}\n[C]文字";
    const document = parseChordPro(source);
    const next = updateMetadata(source, { ...document.metadata, title: "新標題" });
    expect(next).toContain("{title: 新標題}");
    expect(next).toContain("{x-foreign: keep}");
  });

  it("accepts unicode accidentals", () => {
    expect(parseChord("F♯m7")?.accidental).toBe("#");
    expect(parseChord("B♭/D")?.bass?.root).toBe("D");
  });
});

describe("transposition", () => {
  it.each([
    ["C", 2, "D"],
    ["C#m7/G#", 1, "Dm7/A"],
    ["Bbmaj7", 2, "Cmaj7"],
    ["F#sus4", -1, "Fsus4"],
  ])("transposes %s by %i", (chord, semitones, expected) => {
    expect(transposeChord(chord, semitones, expected)).toBe(expected);
  });

  it("transposes only bracketed chord symbols", () => {
    expect(transposeSource("[C]C is text [Am]歌詞", 2, "D")).toBe("[D]C is text [Bm]歌詞");
  });

  it("calculates signed nearest key distance and scale degree", () => {
    expect(pitchDistance("C", "B")).toBe(-1);
    expect(chordToDegree("G7", "C")).toBe("57");
  });
});
