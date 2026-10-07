import { describe, expect, it } from "vitest";
import { BUILTIN_VOICINGS, findVoicing } from "./chords";

describe("findVoicing", () => {
  it("looks up voicings for the chosen instrument", () => {
    expect(findVoicing("C")?.frets).toEqual([-1, 3, 2, 0, 1, 0]);
    expect(findVoicing("C", "ukulele")?.frets).toEqual([0, 0, 0, 3]);
    expect(findVoicing("Cadd9", "ukulele")?.chord).toBe("C");
  });

  it("matches every voicing to its tuning", () => {
    for (const voicing of BUILTIN_VOICINGS) {
      expect(voicing.frets).toHaveLength(voicing.tuning.length);
      expect(voicing.fingers).toHaveLength(voicing.tuning.length);
    }
  });
});
