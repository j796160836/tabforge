import { useEffect, useMemo, useRef, useState } from "react";
import { parseChordPro } from "@tabforge/core/chordpro";
import { capoLabel } from "@tabforge/core/capo";
import type { SongViewState } from "@tabforge/core/types";
import type { HostMessage, LastPlayed, PreviewConfig, WebviewMessage } from "../protocol";
import { ChordDrawer } from "@tabforge/viewer/ChordDrawer";
import { ScoreRenderer } from "@tabforge/viewer/ScoreRenderer";
import { ViewerToolbar } from "@tabforge/viewer/ViewerToolbar";

interface VsCodeApi {
  postMessage(message: WebviewMessage): void;
  setState(state: unknown): void;
}

declare function acquireVsCodeApi(): VsCodeApi;

const vscode = acquireVsCodeApi();

interface Song {
  source: string;
  fileName: string;
}

export function App({ uri }: { uri: string }) {
  const [song, setSong] = useState<Song | null>(null);
  const [viewState, setViewState] = useState<SongViewState | null>(null);
  const [lastPlayed, setLastPlayed] = useState<LastPlayed>(null);
  const [config, setConfig] = useState<PreviewConfig>({ theme: "auto" });
  const [activeChord, setActiveChord] = useState<string | null>(null);
  const [autoScrolling, setAutoScrolling] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const loaded = useRef(false);
  const document = useMemo(() => song ? parseChordPro(song.source) : null, [song?.source]);

  useEffect(() => {
    // Lets the panel serializer reopen this preview after VS Code restarts.
    vscode.setState({ uri });
    const onMessage = (event: MessageEvent<HostMessage>) => {
      const message = event.data;
      switch (message.type) {
        case "init":
          setSong({ source: message.source, fileName: message.fileName });
          setViewState(message.viewState);
          setLastPlayed(message.lastPlayed);
          setConfig(message.config);
          break;
        case "update":
          setSong({ source: message.source, fileName: message.fileName });
          break;
        case "config":
          setConfig(message.config);
          break;
        case "reveal":
          revealLine(message.line);
          break;
      }
    };
    window.addEventListener("message", onMessage);
    vscode.postMessage({ type: "ready" });
    return () => window.removeEventListener("message", onMessage);
  }, [uri]);

  useEffect(() => {
    if (!viewState) return;
    // The first state is the one the host just sent; only changes made here are saved back.
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    const timer = window.setTimeout(() => vscode.postMessage({ type: "viewState", viewState }), 300);
    return () => window.clearTimeout(timer);
  }, [viewState]);

  useEffect(() => applyTheme(config.theme), [config.theme]);

  useEffect(() => {
    if (!autoScrolling || !viewState?.autoScrollSpeed) return;
    const speed = viewState.autoScrollSpeed;
    const timer = window.setInterval(() => window.scrollBy({ top: Math.max(1, speed / 8), behavior: "auto" }), 100);
    return () => window.clearInterval(timer);
  }, [autoScrolling, viewState?.autoScrollSpeed]);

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
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusMode]);

  if (!song || !document || !viewState) return <div className="loading">載入曲譜中…</div>;
  const { metadata } = document;
  const updateViewState = (update: (state: SongViewState) => SongViewState) => setViewState((state) => state && update(state));
  const facts: Array<[string, string]> = [
    ["調性", metadata.key],
    ["原調", metadata.originalKey],
    ["Capo", capoLabel(metadata.capo)],
    ["速度", metadata.tempo ? `${metadata.tempo} BPM` : ""],
    ["拍號", metadata.timeSignature],
  ];
  const credits = [metadata.artist, metadata.composer && `曲／${metadata.composer}`, metadata.lyricist && `詞／${metadata.lyricist}`, metadata.arranger && `編／${metadata.arranger}`].filter(Boolean);

  return (
    <div className={`preview-shell${focusMode ? " focus-mode" : ""}`} onClick={() => autoScrolling && setAutoScrolling(false)}>
      <header className="song-header">
        <div>
          <div className="eyebrow">{song.fileName}</div>
          <h1>{metadata.title}</h1>
          {metadata.subtitle && <p className="subtitle">{metadata.subtitle}</p>}
          {credits.length > 0 && <p>{credits.join(" · ")}</p>}
        </div>
        <div className="song-facts">
          {facts.filter(([, value]) => value).map(([label, value]) => <span key={label}><small>{label}</small>{value}</span>)}
          {metadata.tags.length > 0 && <span><small>標籤</small>{metadata.tags.join("、")}</span>}
        </div>
      </header>
      <ViewerToolbar
        title={metadata.title}
        focusMode={focusMode}
        onToggleFocus={() => setFocusMode((value) => !value)}
        metadata={metadata}
        viewState={viewState}
        onChange={updateViewState}
        lastPlayed={lastPlayed}
        autoScrolling={autoScrolling}
        onToggleAutoScroll={() => setAutoScrolling((value) => !value)}
      />
      <div className="score-container" onDoubleClick={(event) => openLine(event.target)}>
        <ScoreRenderer
          document={document}
          transpose={viewState.transpose}
          capo={viewState.capo}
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
      {activeChord && <ChordDrawer key={`${activeChord}-${viewState.instrument}`} chord={activeChord} instrument={viewState.instrument} onClose={() => setActiveChord(null)} />}
    </div>
  );
}

/** Scrolls to the score line rendered from the given 0-based source line, or the nearest one above it. */
function revealLine(line: number) {
  let target: HTMLElement | null = null;
  window.document.querySelectorAll<HTMLElement>("[data-line]").forEach((element) => {
    if (Number(element.dataset.line) <= line) target = element;
  });
  const element = target as HTMLElement | null;
  if (!element) return;
  element.classList.remove("reveal-flash");
  void element.offsetWidth;
  element.classList.add("reveal-flash");
  const bounds = element.getBoundingClientRect();
  // Leave lines that are already comfortably on screen where they are.
  if (bounds.top > window.innerHeight * .2 && bounds.bottom < window.innerHeight * .8) return;
  element.scrollIntoView({ block: "center", behavior: "smooth" });
}

function openLine(target: EventTarget) {
  const element = (target as HTMLElement).closest<HTMLElement>("[data-line]");
  if (element) vscode.postMessage({ type: "openLine", line: Number(element.dataset.line) });
}

function applyTheme(theme: PreviewConfig["theme"]) {
  const root = window.document.documentElement;
  const update = () => {
    const vscodeDark = window.document.body.classList.contains("vscode-dark") || window.document.body.classList.contains("vscode-high-contrast");
    root.dataset.theme = theme === "auto" ? (vscodeDark ? "dark" : "light") : theme;
  };
  update();
  if (theme !== "auto") return;
  // VS Code swaps the body class when the color theme changes.
  const observer = new MutationObserver(update);
  observer.observe(window.document.body, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
