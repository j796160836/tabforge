import { useEffect, useMemo, useRef, useState } from "react";
import { capoLabel } from "@tabforge/core/capo";
import { parseChordPro } from "@tabforge/core/chordpro";
import { t, translate, type Locale } from "@tabforge/core/i18n";
import type { SongViewState } from "@tabforge/core/types";
import { ChordDrawer } from "@tabforge/viewer/ChordDrawer";
import { ScoreRenderer } from "@tabforge/viewer/ScoreRenderer";
import { ViewerToolbar } from "@tabforge/viewer/ViewerToolbar";
import type { SiteMessages } from "./locales";
import englishSong from "./songs/demo.en.cho?raw";
import simplifiedSong from "./songs/demo.zh-Hans.cho?raw";
import traditionalSong from "./songs/demo.zh-Hant.cho?raw";

/** The sample song for a language: written in Chinese for the Chinese pages, otherwise the English song with its labels translated. */
export function demoSong(locale: Locale, copy: SiteMessages["demo"]): { source: string; fileName: string } {
  if (locale === "zh-Hant") return { source: traditionalSong, fileName: "海岸線練習曲.cho" };
  if (locale === "zh-Hans") return { source: simplifiedSong, fileName: "海岸线练习曲.cho" };
  const labels: Record<string, string> = {
    subtitle: copy.songSubtitle,
    tip: copy.songTip,
    verse: translate(locale, "section.verse"),
    chorus: translate(locale, "section.chorus"),
  };
  return { source: englishSong.replace(/@@(\w+)@@/g, (match, name: string) => labels[name] ?? match), fileName: "harbor-lights.cho" };
}

function initialViewState(capo: number): SongViewState {
  return { transpose: 0, capo, zoom: 1, chordScale: 1, diagramScale: 1, displayMode: "name", diagramLayout: "none", instrument: "guitar", columns: 1, autoScrollSpeed: 16, scrollTop: 0 };
}

/**
 * The app's own score viewer on a sample song: toolbar, score and chord drawer from @tabforge/viewer,
 * plus a plain text editor for the ChordPro source. State lives only in this component.
 */
export function Demo({ locale, copy }: { locale: Locale; copy: SiteMessages["demo"] }) {
  const { source: original, fileName } = useMemo(() => demoSong(locale, copy), [locale, copy]);
  const [source, setSource] = useState(original);
  const [tab, setTab] = useState<"play" | "edit">("play");
  const document = useMemo(() => parseChordPro(source), [source]);
  const [viewState, setViewState] = useState(() => initialViewState(document.metadata.capo));
  const [activeChord, setActiveChord] = useState<string | null>(null);
  const [autoScrolling, setAutoScrolling] = useState(false);
  // Focus mode fills the viewport with the demo. Plain CSS, because iOS Safari has no Fullscreen API for elements.
  const [focusMode, setFocusMode] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const { metadata } = document;
  // While editing, the preview shows the song as written, so it matches the source beside it.
  const editing = tab === "edit";

  useEffect(() => {
    if (!activeChord) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setActiveChord(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeChord]);

  useEffect(() => {
    if (!focusMode) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !window.document.querySelector(".tool-menu.open, .chord-drawer")) setFocusMode(false);
    };
    window.document.documentElement.classList.add("demo-focus");
    window.addEventListener("keydown", onKey);
    return () => { window.document.documentElement.classList.remove("demo-focus"); window.removeEventListener("keydown", onKey); };
  }, [focusMode]);

  useEffect(() => {
    if (!autoScrolling) return;
    const scroller = focusMode && frame.current ? frame.current : window;
    const timer = window.setInterval(() => scroller.scrollBy({ top: Math.max(1, viewState.autoScrollSpeed / 8) }), 100);
    const stop = () => setAutoScrolling(false);
    window.addEventListener("pointerdown", stop);
    window.addEventListener("wheel", stop, { passive: true });
    return () => { window.clearInterval(timer); window.removeEventListener("pointerdown", stop); window.removeEventListener("wheel", stop); };
  }, [autoScrolling, focusMode, viewState.autoScrollSpeed]);

  const facts: Array<[string, string]> = [
    [t("toolbar.key"), metadata.key],
    [t("song.originalKey"), metadata.originalKey],
    [t("song.maleKey"), metadata.maleKey],
    [t("song.femaleKey"), metadata.femaleKey],
    [t("toolbar.capo"), capoLabel(metadata.capo)],
    [t("song.tempo"), metadata.tempo ? `${metadata.tempo} BPM` : ""],
    [t("song.time"), metadata.timeSignature],
  ];
  const reset = () => {
    setSource(original);
    setViewState(initialViewState(parseChordPro(original).metadata.capo));
    setActiveChord(null);
  };

  return (
    <div ref={frame} className={`demo-frame${focusMode ? " focus" : ""}`}>
      <div className="demo-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "play"} className={tab === "play" ? "active" : ""} onClick={() => setTab("play")}>{copy.tabPlay}</button>
        <button role="tab" aria-selected={tab === "edit"} className={tab === "edit" ? "active" : ""} onClick={() => setTab("edit")}>{copy.tabEdit}</button>
        <span className="demo-file">{fileName}</span>
        <button className="demo-reset" onClick={reset} disabled={source === original && viewState.transpose === 0 && viewState.capo === metadata.capo && viewState.displayMode === "name"}>{copy.reset}</button>
      </div>
      <div className={`demo-body${tab === "edit" ? " editing" : ""}`}>
        {tab === "edit" && (
          <div className="demo-editor">
            <p>{copy.editHint}</p>
            <textarea value={source} onChange={(event) => setSource(event.target.value)} spellCheck={false} dir="ltr" aria-label={copy.tabEdit} />
          </div>
        )}
        <div className="demo-player">
          <header className="song-header">
            <h3>{metadata.title || t("song.untitled")}</h3>
            {metadata.subtitle && <p className="subtitle">{metadata.subtitle}</p>}
            {metadata.artist && <p>{metadata.artist}</p>}
            <div className="song-facts">
              {facts.filter(([, value]) => value).map(([label, value]) => <span key={label}><small>{label}</small>{value}</span>)}
            </div>
          </header>
          {tab === "play" && (
            <ViewerToolbar
              title={metadata.title}
              focusMode={focusMode}
              onToggleFocus={() => setFocusMode((value) => !value)}
              metadata={metadata}
              viewState={viewState}
              onChange={(update) => setViewState(update)}
              lastPlayed={null}
              autoScrolling={autoScrolling}
              onToggleAutoScroll={() => setAutoScrolling((value) => !value)}
            />
          )}
          <div className="score-container">
            <ScoreRenderer
              document={document}
              transpose={editing ? 0 : viewState.transpose}
              capo={editing ? metadata.capo : viewState.capo}
              displayMode={viewState.displayMode}
              diagramLayout={viewState.diagramLayout}
              instrument={viewState.instrument}
              zoom={viewState.zoom}
              chordScale={viewState.chordScale}
              diagramScale={viewState.diagramScale}
              columns={viewState.columns}
              onChordClick={setActiveChord}
            />
          </div>
          <p className="demo-hint">{copy.tapHint}</p>
        </div>
      </div>
      {activeChord && <ChordDrawer key={`${activeChord}-${viewState.instrument}`} chord={activeChord} instrument={viewState.instrument} onClose={() => setActiveChord(null)} />}
    </div>
  );
}
