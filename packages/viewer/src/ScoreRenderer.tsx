import { chordToDegree, keyAt, shapeShift, transposeChord } from "@tabforge/core/transpose";
import { findVoicing } from "@tabforge/core/chords";
import type { ChordDisplayMode, DiagramLayout, InlineToken, Instrument, SongDocument } from "@tabforge/core/types";
import { t } from "@tabforge/core/i18n";
import { ChordDiagram } from "./ChordDiagram";
import { useLocale } from "./i18n";

interface Props {
  document: SongDocument;
  transpose: number;
  /**
   * Capo fret: chords are drawn as the shapes to fret below the capo, so they sound in the transposed key.
   * Defaults to the song's own {capo}, which shows the chords as written.
   */
  capo?: number;
  displayMode: ChordDisplayMode;
  diagramLayout?: DiagramLayout;
  instrument?: Instrument;
  zoom: number;
  chordScale: number;
  diagramScale: number;
  columns: 1 | 2;
  onChordClick?: (chord: string) => void;
}

export function ScoreRenderer({ document, transpose, capo = document.metadata.capo, displayMode, diagramLayout = "none", instrument = "guitar", zoom, chordScale, diagramScale, columns, onChordClick }: Props) {
  useLocale();
  const shift = shapeShift(document.metadata.capo, transpose, capo);
  const key = keyAt(document.metadata.key || "C", shift);
  const lyricsOnly = displayMode === "lyrics";
  const layout = displayMode === "name" ? diagramLayout : "none";
  const collected = layout === "right" || layout === "bottom";
  const sheet = (
    <article dir={lyricDirection(document)} className={`score-sheet columns-${columns}${lyricsOnly ? " lyrics-mode" : ""}`} style={{ "--score-zoom": zoom, "--chord-scale": chordScale } as React.CSSProperties}>
      {document.blocks.map((block, blockIndex) => {
        if (block.type === "directive") {
          if (block.name === "comment") return <p className="score-note" key={blockIndex} data-line={blockIndex}>{block.value}</p>;
          return null;
        }
        if (block.type === "comment") return <p className="score-note" key={blockIndex} data-line={blockIndex}>{block.value}</p>;
        if (block.type === "blank") return <div className="score-blank" key={blockIndex} aria-hidden="true" />;
        if (block.type === "section-start") return <h3 className="section-heading" key={blockIndex} data-line={blockIndex}>{block.label || sectionLabel(block.kind)}</h3>;
        if (block.type === "section-end") return null;
        if (lyricsOnly) {
          const lyric = block.tokens.map((token) => token.type === "text" ? token.value : "").join("");
          // Chord-only lines (intros, interludes) have nothing left to show.
          return lyric.trim() ? <p className="lyric-line lyrics-only" key={blockIndex} data-line={blockIndex}>{lyric}</p> : null;
        }
        return (
          <div className="lyric-line" key={blockIndex} data-line={blockIndex}>
            {groupInlineTokens(block.tokens).map((segment, segmentIndex) => {
              if (!segment.chord) return <span className="chord-segment plain" key={segmentIndex}><span className="chord-spacer" aria-hidden="true" /><span className="chord-lyric">{segment.lyric || "\u00a0"}</span></span>;
              const chord = transposeChord(segment.chord, shift, key);
              const label = displayMode === "degree" ? chordToDegree(chord, key) : chord;
              const voicing = findVoicing(chord, instrument);
              return (
                <span className={`chord-segment mode-${displayMode}${layout === "inline" ? " with-diagram" : ""}`} key={segmentIndex}>
                  <button className="inline-chord" onClick={() => onChordClick?.(chord)} title={t("score.viewChord", { chord })}>
                    <span>{label}</span>
                    {layout === "inline" && voicing && <ChordDiagram voicing={voicing} compact scale={diagramScale} showTitle={false} />}
                  </button>
                  <span className="chord-lyric">{segment.lyric || "\u00a0"}</span>
                </span>
              );
            })}
          </div>
        );
      })}
    </article>
  );
  if (!collected) return sheet;
  return (
    <div className={`score-body diagrams-${layout}`}>
      {sheet}
      <aside className="chord-collection" aria-label={t("score.songChords")}>
        <h3>{t("score.songChords")}</h3>
        <div className="chord-collection-grid" style={{ "--diagram-scale": diagramScale } as React.CSSProperties}>
          {songChords(document, shift).map((chord) => {
            const voicing = findVoicing(chord, instrument);
            return (
              <button className="collected-chord" key={chord} onClick={() => onChordClick?.(chord)} title={t("score.viewChord", { chord })}>
                <span>{chord}</span>
                {voicing ? <ChordDiagram voicing={voicing} compact scale={diagramScale} showTitle={false} /> : <small>{t("score.noVoicing")}</small>}
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}

/** Distinct chords of the song in order of first appearance, shifted by `semitones`. */
export function songChords(document: SongDocument, semitones: number) {
  const key = keyAt(document.metadata.key || "C", semitones);
  const chords = document.blocks.flatMap((block) => block.type === "line"
    ? block.tokens.flatMap((token) => token.type === "chord" ? [transposeChord(token.value, semitones, key)] : [])
    : []);
  return [...new Set(chords)];
}

export function groupInlineTokens(tokens: InlineToken[]) {
  const segments: Array<{ chord?: string; lyric: string }> = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.type === "text") {
      segments.push({ lyric: token.value });
      continue;
    }
    const next = tokens[index + 1];
    const lyric = next?.type === "text" ? next.value : "";
    segments.push({ chord: token.value, lyric });
    if (next?.type === "text") index += 1;
  }
  return segments;
}

function sectionLabel(kind: string) {
  if (kind.includes("chorus")) return t("section.chorus");
  if (kind.includes("bridge")) return t("section.bridge");
  if (kind.includes("verse")) return t("section.verse");
  return kind;
}

/** The song's own writing direction, so a Chinese song stays left-to-right inside the Arabic UI and vice versa. */
function lyricDirection(document: SongDocument): "rtl" | "ltr" {
  for (const block of document.blocks) {
    if (block.type !== "line") continue;
    for (const token of block.tokens) {
      if (token.type !== "text") continue;
      const strong = token.value.match(/[\p{L}]/u)?.[0];
      if (strong) return /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(strong) ? "rtl" : "ltr";
    }
  }
  return "ltr";
}
