import { describe, expect, it } from "vitest";
import { normalizeSongViewState } from "./repository";

describe("normalizeSongViewState", () => {
  it("migrates the removed name and diagram mode to diagram", () => {
    expect(normalizeSongViewState({ displayMode: "both" }).displayMode).toBe("diagram");
  });

  it("preserves legacy chord size and saves independent scales", () => {
    expect(normalizeSongViewState({ zoom: 1.3 }).chordScale).toBe(1.3);
    const state = normalizeSongViewState({ zoom: 1.5, chordScale: .8, diagramScale: 1.2 });
    expect([state.zoom, state.chordScale, state.diagramScale]).toEqual([1.5, .8, 1.2]);
    expect(normalizeSongViewState({ chordScale: 4 }).chordScale).toBe(1.6);
    expect(normalizeSongViewState({ chordScale: .2 }).chordScale).toBe(.7);
  });

  it("adds and clamps the independent diagram scale", () => {
    expect(normalizeSongViewState({}).diagramScale).toBe(1);
    expect(normalizeSongViewState({ diagramScale: 4 }).diagramScale).toBe(1.6);
    expect(normalizeSongViewState({ diagramScale: .2 }).diagramScale).toBe(.7);
  });

  it("seeds new songs from a fallback and clamps capo", () => {
    expect(normalizeSongViewState({ capo: 3 }).capo).toBe(3);
    expect(normalizeSongViewState({ capo: 20 }).capo).toBe(12);
    expect(normalizeSongViewState({ capo: -1, transpose: 2 })).toMatchObject({ capo: 0, transpose: 2 });
  });
});
