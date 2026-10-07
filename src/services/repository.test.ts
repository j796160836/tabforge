import { describe, expect, it } from "vitest";
import { normalizeSongViewState } from "./repository";

describe("normalizeSongViewState", () => {
  it("migrates the removed name and diagram mode to diagram", () => {
    expect(normalizeSongViewState({ displayMode: "both" }).displayMode).toBe("diagram");
  });

  it("adds and clamps the independent diagram scale", () => {
    expect(normalizeSongViewState({}).diagramScale).toBe(1);
    expect(normalizeSongViewState({ diagramScale: 4 }).diagramScale).toBe(1.6);
    expect(normalizeSongViewState({ diagramScale: .2 }).diagramScale).toBe(.7);
  });
});
