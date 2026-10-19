import { describe, expect, it } from "vitest";
import { shapeShift, soundingKey } from "./transpose";

describe("song capo", () => {
  it("sounds the written key raised by the song's capo", () => {
    expect(soundingKey("G", 1, 0)).toBe("Ab");
    expect(soundingKey("G", 1, -1)).toBe("G");
    expect(soundingKey("Em", 3, 0)).toBe("Gm");
    expect(soundingKey("C", 0, 2)).toBe("D");
  });

  it("lowers the sounding key when tuned down", () => {
    expect(soundingKey("G", -1, 0)).toBe("F#");
  });

  it("keeps the written shapes at the song's own capo", () => {
    expect(shapeShift(1, 0, 1)).toBe(0);
    expect(shapeShift(-2, 0, -2)).toBe(0);
  });

  it("moves the shapes when the player changes capo or key", () => {
    // G shapes at capo 1 sound Ab; without a capo, Ab needs Ab shapes.
    expect(shapeShift(1, 0, 0)).toBe(1);
    // Same sounding key with capo 3: F shapes.
    expect(shapeShift(1, 0, 3)).toBe(-2);
    expect(shapeShift(0, 2, 2)).toBe(0);
  });
});
