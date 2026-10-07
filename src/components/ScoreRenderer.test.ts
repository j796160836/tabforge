import { describe, expect, it } from "vitest";
import { parseInline } from "../domain/chordpro";
import { groupInlineTokens } from "./ScoreRenderer";

describe("groupInlineTokens", () => {
  it("pairs every chord with the lyric that follows it", () => {
    const tokens = parseInline("[G]末班車穿過雨  [D/F#]燈火留在玻璃");

    expect(groupInlineTokens(tokens)).toEqual([
      { chord: "G", lyric: "末班車穿過雨  " },
      { chord: "D/F#", lyric: "燈火留在玻璃" },
    ]);
  });

  it("preserves text before the first chord and consecutive chords", () => {
    const tokens = parseInline("前奏 [C][G]開始");

    expect(groupInlineTokens(tokens)).toEqual([
      { lyric: "前奏 " },
      { chord: "C", lyric: "" },
      { chord: "G", lyric: "開始" },
    ]);
  });
});
