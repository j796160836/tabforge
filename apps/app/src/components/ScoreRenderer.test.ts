import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseChordPro } from "@tabforge/core/chordpro";
import { ScoreRenderer } from "./ScoreRenderer";
import { parseInline } from "@tabforge/core/chordpro";
import { groupInlineTokens, songChords } from "./ScoreRenderer";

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

describe("independent score sizes", () => {
  it("passes separate lyric, chord and diagram scales to the rendered score", () => {
    const props = { document: parseChordPro("{title: 練習}\n[C]歌詞"), transpose: 0, zoom: 1.5, chordScale: .8, diagramScale: 1.2, columns: 1 as const };
    const text = renderToStaticMarkup(createElement(ScoreRenderer, { ...props, displayMode: "name" }));
    expect(text).toContain("--score-zoom:1.5;--chord-scale:0.8");
    const small = renderToStaticMarkup(createElement(ScoreRenderer, { ...props, displayMode: "name", diagramLayout: "inline", diagramScale: .7 }));
    const large = renderToStaticMarkup(createElement(ScoreRenderer, { ...props, displayMode: "name", diagramLayout: "inline" }));
    expect(large).toContain("--score-zoom:1.5;--chord-scale:0.8");
    expect(small).not.toEqual(large);
    expect(large).toContain("<span>C</span>");
    expect(large).not.toContain("diagram-title");
  });
});

describe("capo", () => {
  const document = parseChordPro("{key: A}\n[A]歌[E]詞[F#m]");
  const render = (transpose: number, capo: number, displayMode: "name" | "degree" = "name") =>
    renderToStaticMarkup(createElement(ScoreRenderer, { document, transpose, capo, displayMode, zoom: 1, chordScale: 1, diagramScale: 1, columns: 1 }));

  it("shows the shapes to play below the capo", () => {
    const text = render(0, 2);
    expect(text).toContain("<span>G</span>");
    expect(text).toContain("<span>D</span>");
    expect(text).toContain("<span>Em</span>");
  });

  it("combines with transpose", () => {
    expect(render(2, 2)).toContain("<span>A</span>");
    expect(render(1, 3)).toContain("<span>Em</span>");
  });

  it("tuning down shifts shapes up", () => {
    expect(render(0, -1)).toContain("<span>Bb</span>");
    expect(render(-2, -2)).toContain("<span>A</span>");
  });

  it("keeps degrees unchanged", () => {
    expect(render(0, 2, "degree")).toContain("<span>5</span>");
  });
});

describe("song with its own capo", () => {
  // Chords are written as G shapes for capo 1, so the song sounds in Ab.
  const document = parseChordPro("{key: G}\n{original_key: Ab}\n{capo: 1}\n[G]歌[Em]詞[D/F#]");
  const render = (props: Record<string, unknown>) =>
    renderToStaticMarkup(createElement(ScoreRenderer, { document, transpose: 0, displayMode: "name", zoom: 1, chordScale: 1, diagramScale: 1, columns: 1, ...props }));

  it("shows the chords as written at the song's capo", () => {
    for (const html of [render({ capo: 1 }), render({})]) {
      expect(html).toContain("<span>G</span>");
      expect(html).toContain("<span>Em</span>");
      expect(html).toContain("<span>D/F#</span>");
      expect(html).not.toContain("<span>F#</span>");
    }
  });

  it("shows the sounding chords without a capo", () => {
    const html = render({ capo: 0 });
    expect(html).toContain("<span>Ab</span>");
    expect(html).toContain("<span>Fm</span>");
  });

  it("keeps the sounding key when the capo moves", () => {
    expect(render({ capo: 3 })).toContain("<span>F</span>");
    expect(render({ transpose: -1, capo: 0 })).toContain("<span>G</span>");
  });

  it("follows tuning down", () => {
    const tunedDown = parseChordPro("{key: G}\n{capo: 11}\n{x-tune-down: 1}\n[G]歌");
    const html = renderToStaticMarkup(createElement(ScoreRenderer, { document: tunedDown, transpose: 0, displayMode: "name", zoom: 1, chordScale: 1, diagramScale: 1, columns: 1 }));
    expect(html).toContain("<span>G</span>");
  });
});

describe("diagram layouts", () => {
  const document = parseChordPro("{key: C}\n[C]一[G]二\n[C]三[Am]四");
  const render = (diagramLayout: "none" | "inline" | "right" | "bottom") =>
    renderToStaticMarkup(createElement(ScoreRenderer, { document, transpose: 0, displayMode: "name", diagramLayout, zoom: 1, chordScale: 1, diagramScale: 1, columns: 1 }));

  it("collects each chord once beside or below the score", () => {
    for (const layout of ["right", "bottom"] as const) {
      const html = render(layout);
      expect(html).toContain(`diagrams-${layout}`);
      expect(html.match(/class="collected-chord"/g)).toHaveLength(3);
      expect(html).not.toContain("with-diagram");
    }
  });

  it("draws diagrams under chord names only in the inline layout", () => {
    expect(render("inline")).toContain("with-diagram");
    expect(render("inline")).not.toContain("chord-collection");
    expect(render("none")).not.toContain("chord-diagram");
  });

  it("lists collected chords after capo", () => {
    expect(songChords(document, -2)).toEqual(["Bb", "F", "Gm"]);
  });
});

describe("lyrics only and instruments", () => {
  const document = parseChordPro("{key: C}\n[C]  [G]\n[C]一[G]二");
  const render = (props: Record<string, unknown>) =>
    renderToStaticMarkup(createElement(ScoreRenderer, { document, transpose: 0, displayMode: "name", zoom: 1, chordScale: 1, diagramScale: 1, columns: 1, ...props }));

  it("hides chords, diagrams and chord-only lines", () => {
    const html = render({ displayMode: "lyrics", diagramLayout: "right" });
    expect(html).toContain("一二");
    expect(html).not.toContain("inline-chord");
    expect(html).not.toContain("chord-collection");
    expect(html.match(/lyrics-only/g)).toHaveLength(1);
  });

  it("hides diagrams while showing degrees", () => {
    const html = render({ displayMode: "degree", diagramLayout: "inline" });
    expect(html).not.toContain("chord-diagram");
    expect(render({ displayMode: "degree", diagramLayout: "right" })).not.toContain("chord-collection");
  });

  it("draws four-string diagrams for ukulele", () => {
    const strings = (html: string) => html.match(/<svg[^]*?<\/svg>/)![0].match(/<line /g)!.length - 6;
    expect(strings(render({ diagramLayout: "inline" }))).toBe(6);
    expect(strings(render({ diagramLayout: "inline", instrument: "ukulele" }))).toBe(4);
  });
});
