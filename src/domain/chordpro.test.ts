import { describe, expect, it } from "vitest";
import { capoConflict, parseChord, parseChordPro, resolveCapoConflict, serializeDocument, updateMetadata } from "./chordpro";
import { capoLabel, clampCapo } from "./capo";
import { chordToDegree, keyAt, pitchDistance, transposeChord, transposeSource } from "./transpose";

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

describe("singer key suggestions", () => {
  it("parses and writes male and female keys", () => {
    const document = parseChordPro("{title: 歌}\n{x-male-key: G}\n{x-female-key: C}");
    expect([document.metadata.maleKey, document.metadata.femaleKey]).toEqual(["G", "C"]);
    const next = updateMetadata(document.source, { ...document.metadata, femaleKey: "D" });
    expect(parseChordPro(next).metadata.femaleKey).toBe("D");
  });
});

describe("keyAt", () => {
  it("spells transposed keys like the key picker", () => {
    expect([keyAt("C", 1), keyAt("A", -3), keyAt("G", 11), keyAt("Am", 2)]).toEqual(["Db", "F#", "F#", "Bm"]);
  });
});

describe("capo and tune-down", () => {
  it("labels and clamps capo values", () => {
    expect([-2, -1, 0, 3].map(capoLabel)).toEqual(["降全音", "降半音", "不夾", "Capo 3"]);
    expect([clampCapo(-5), clampCapo(20), clampCapo(Number.NaN)]).toEqual([-2, 12, 0]);
  });

  it("stores tuning down as a ChordPro-compatible extension", () => {
    const document = parseChordPro("{title: 歌}\n{capo: 0}\n[C]歌");
    const tuned = updateMetadata(document.source, { ...document.metadata, capo: -1 });
    expect(tuned).toContain("{capo: 11}");
    expect(tuned).toContain("{x-tune-down: 1}");
    expect(updateMetadata(document.source, { ...document.metadata, capo: -2 })).toContain("{capo: 10}");
    expect(parseChordPro(tuned).metadata.capo).toBe(-1);
    const capo = updateMetadata(tuned, { ...document.metadata, capo: 3 });
    expect(capo).toContain("{capo: 3}");
    expect(capo).not.toContain("x-tune-down");
    expect(parseChordPro("{x-tune-down: 2}\n{capo: 10}").metadata.capo).toBe(-2);
    // {x-tune-down} wins even if another app changed {capo}.
    expect(parseChordPro("{capo: 3}\n{x-tune-down: 1}").metadata.capo).toBe(-1);
    expect(parseChordPro("{capo: -1}").metadata.capo).toBe(-1);
  });
});

describe("capo conflicts", () => {
  const source = "{title: 歌}\n{capo: 3}\n{x-tune-down: 1}\n[C]歌";

  it("flags a capo that no longer matches the tune-down", () => {
    const document = parseChordPro(source);
    expect(capoConflict(document)).toEqual({ capo: 3, tuneDown: 1, line: 2 });
    expect(document.errors).toEqual([expect.objectContaining({ line: 2, message: expect.stringContaining("不一致") })]);
    expect(capoConflict(parseChordPro("{capo: 11}\n{x-tune-down: 1}"))).toBeNull();
    expect(capoConflict(parseChordPro("{capo: 3}"))).toBeNull();
  });

  it("resolves toward either the tune-down or the capo", () => {
    const tuned = resolveCapoConflict(source, "tune-down");
    expect(tuned).toContain("{capo: 11}");
    expect(parseChordPro(tuned).metadata.capo).toBe(-1);
    const capo = resolveCapoConflict(source, "capo");
    expect(capo).not.toContain("x-tune-down");
    expect(parseChordPro(capo).metadata.capo).toBe(3);
  });

  it("keeps the conflict when unrelated metadata changes", () => {
    const document = parseChordPro(source);
    const next = updateMetadata(source, { ...document.metadata, title: "新歌名" });
    expect(next).toContain("{title: 新歌名}");
    expect(capoConflict(parseChordPro(next))).not.toBeNull();
  });
});
