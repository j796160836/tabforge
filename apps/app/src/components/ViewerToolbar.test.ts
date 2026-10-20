import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseChordPro } from "@tabforge/core/chordpro";
import type { SongViewState } from "@tabforge/core/types";
import { ViewerToolbar } from "./ViewerToolbar";

const VIEW: SongViewState = { transpose: 0, capo: 0, zoom: 1, chordScale: 1, diagramScale: 1, displayMode: "name", diagramLayout: "none", instrument: "guitar", columns: 1, autoScrollSpeed: 16, scrollTop: 0 };

describe("key summary", () => {
  // G shapes with capo 1, sounding in Ab.
  const metadata = parseChordPro("{key: G}\n{original_key: Ab}\n{capo: 1}\n[G]歌").metadata;
  const render = (view: Partial<SongViewState>) => renderToStaticMarkup(createElement(ViewerToolbar, {
    metadata, viewState: { ...VIEW, ...view }, onChange: () => {}, lastPlayed: null,
    autoScrolling: false, onToggleAutoScroll: () => {}, title: "", focusMode: false, onToggleFocus: () => {},
  }));

  it("names the key the song sounds in, not the written shapes", () => {
    expect(render({ capo: 1 })).toContain("<strong>Ab 調 · Capo 1</strong>");
  });

  it("keeps the sounding key when only the capo changes", () => {
    expect(render({ capo: 0 })).toContain("<strong>Ab 調</strong>");
  });

  it("moves with transpose", () => {
    expect(render({ transpose: -1, capo: 1 })).toContain("<strong>G 調 · Capo 1</strong>");
  });
});
