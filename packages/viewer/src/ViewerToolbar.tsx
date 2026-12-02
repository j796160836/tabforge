import { useEffect, useState, type ReactNode } from "react";
import { MAX_CAPO, MIN_CAPO, capoLabel, clampCapo } from "@tabforge/core/capo";
import { ALL_KEYS, keyAt, pitchDistance, soundingKey } from "@tabforge/core/transpose";
import { t, type MessageKey } from "@tabforge/core/i18n";
import type { ChordDisplayMode, DiagramLayout, Instrument, SongMetadata, SongViewState } from "@tabforge/core/types";
import { useLocale } from "./i18n";

type Menu = "key" | "display";
type UpdateState = (update: (state: SongViewState) => SongViewState) => void;

interface Props {
  metadata: SongMetadata;
  viewState: SongViewState;
  onChange: UpdateState;
  /** Transpose and capo the song was left at last time, or null on first play. */
  lastPlayed: Pick<SongViewState, "transpose" | "capo"> | null;
  autoScrolling: boolean;
  onToggleAutoScroll: () => void;
  /** Song title, shown in the toolbar while the header is hidden in focus mode. */
  title: string;
  focusMode: boolean;
  onToggleFocus: () => void;
}

const DISPLAY_MODES: Array<[ChordDisplayMode, MessageKey]> = [["name", "toolbar.modeName"], ["degree", "toolbar.modeDegree"], ["lyrics", "toolbar.modeLyrics"]];
const INSTRUMENTS: Array<[Instrument, MessageKey]> = [["guitar", "instrument.guitar"], ["ukulele", "instrument.ukulele"]];
const DIAGRAM_LAYOUTS: Array<[DiagramLayout, MessageKey]> = [["none", "toolbar.layoutNone"], ["inline", "toolbar.layoutInline"], ["right", "toolbar.layoutRight"], ["bottom", "toolbar.layoutBottom"]];

export function ViewerToolbar({ metadata, viewState, onChange, lastPlayed, autoScrolling, onToggleAutoScroll, title, focusMode, onToggleFocus }: Props) {
  useLocale();
  const [openMenu, setOpenMenu] = useState<Menu | null>(null);
  // Keys here are what the song sounds in; the written chords are shapes for the song's own capo.
  const baseKey = soundingKey(metadata.key, metadata.capo, 0);
  const playKey = soundingKey(metadata.key, metadata.capo, viewState.transpose);
  const shapeKey = keyAt(playKey, -viewState.capo);
  const lyricsOnly = viewState.displayMode === "lyrics";
  // Diagrams only accompany chord names; degrees and lyrics-only hide them.
  const diagramsAvailable = viewState.displayMode === "name";
  const showDiagrams = diagramsAvailable && viewState.diagramLayout !== "none";
  const displaySummary = [
    DISPLAY_MODES.find(([mode]) => mode === viewState.displayMode)?.[1],
    showDiagrams && INSTRUMENTS.find(([instrument]) => instrument === viewState.instrument)?.[1],
  ].filter((key): key is MessageKey => Boolean(key)).map((key) => t(key)).join(" · ");
  const toggle = (menu: Menu) => setOpenMenu((current) => current === menu ? null : menu);
  const close = () => setOpenMenu(null);
  const set = (patch: Partial<SongViewState>) => onChange((state) => ({ ...state, ...patch }));
  const setKey = (key: string) => set({ transpose: pitchDistance(baseKey, key) });
  const setCapo = (capo: number) => set({ capo: clampCapo(capo) });

  const presets: Array<{ label: string; key: string; capo?: number; transpose?: number }> = [
    { label: t("toolbar.presetOriginal"), key: metadata.originalKey },
    { label: t("toolbar.presetMale"), key: metadata.maleKey },
    { label: t("toolbar.presetFemale"), key: metadata.femaleKey },
  ].filter((preset) => preset.key);
  if (lastPlayed) presets.push({ label: t("toolbar.presetLast"), key: soundingKey(metadata.key, metadata.capo, lastPlayed.transpose), transpose: lastPlayed.transpose, capo: lastPlayed.capo });

  return (
    <div className="viewer-tools">
      {focusMode && <strong className="focus-title">{title}</strong>}
      <ToolMenu label={t("toolbar.key")} summary={`${t("song.keyName", { key: playKey })}${viewState.capo ? ` · ${capoLabel(viewState.capo)}` : ""}`} open={openMenu === "key"} onToggle={() => toggle("key")} onClose={close}>
        <section>
          <h4>{t("toolbar.transpose")}<small>{t("toolbar.writtenIn", { key: baseKey })}{metadata.capo ? t("toolbar.shapes", { key: metadata.key }) : ""}</small></h4>
          <div className="key-stepper">
            <button aria-label={t("toolbar.halfDown")} onClick={() => set({ transpose: viewState.transpose - 1 })}>−</button>
            <output aria-live="polite">{playKey}<small>{viewState.transpose > 0 ? `+${viewState.transpose}` : viewState.transpose || t("toolbar.asWritten")}</small></output>
            <button aria-label={t("toolbar.halfUp")} onClick={() => set({ transpose: viewState.transpose + 1 })}>＋</button>
          </div>
          <div className="key-grid">{ALL_KEYS.map((key) => <button key={key} className={key === playKey ? "active-button" : ""} onClick={() => setKey(key)}>{key}</button>)}</div>
        </section>
        {presets.length > 0 && <section>
          <h4>{t("toolbar.presets")}</h4>
          <div className="preset-list">{presets.map((preset) => {
            const active = preset.transpose === undefined
              ? pitchDistance(preset.key, playKey) === 0
              : preset.transpose === viewState.transpose && preset.capo === viewState.capo;
            return <button key={preset.label} className={active ? "active-button" : ""} onClick={() => preset.transpose === undefined ? setKey(preset.key) : set({ transpose: preset.transpose, capo: preset.capo })}>
              <small>{preset.label}</small><strong>{preset.key}</strong>{preset.capo ? <small>{capoLabel(preset.capo)}</small> : null}
            </button>;
          })}</div>
        </section>}
        <section>
          <h4>{t("toolbar.capoTuning")}<small>{t("toolbar.suggested", { capo: capoLabel(metadata.capo) })}</small></h4>
          <Stepper label={t("toolbar.capo")} value={viewState.capo > 0 ? viewState.capo : capoLabel(viewState.capo)} onDown={() => setCapo(viewState.capo - 1)} onUp={() => setCapo(viewState.capo + 1)} canDown={viewState.capo > MIN_CAPO} canUp={viewState.capo < MAX_CAPO} />
          {viewState.capo !== 0 && <p className="capo-hint">{[viewState.capo < 0 && t("toolbar.allStrings", { label: capoLabel(viewState.capo) }), t("toolbar.capoHint", { key: playKey, shape: shapeKey })].filter(Boolean).join(" · ")}</p>}
        </section>
      </ToolMenu>
      <ToolMenu label={t("toolbar.display")} summary={displaySummary} open={openMenu === "display"} onToggle={() => toggle("display")} onClose={close}>
        <section>
          <h4>{t("toolbar.chordLabels")}</h4>
          <div className="segmented-choice">{DISPLAY_MODES.map(([mode, label]) => <button key={mode} className={viewState.displayMode === mode ? "active-button" : ""} onClick={() => set({ displayMode: mode })}>{t(label)}</button>)}</div>
        </section>
        <section>
          <h4>{t("toolbar.diagrams")}{!diagramsAvailable && <small>{t("toolbar.hiddenWith", { mode: t(lyricsOnly ? "toolbar.modeLyrics" : "toolbar.modeDegree") })}</small>}</h4>
          <div className="segmented-choice">{INSTRUMENTS.map(([instrument, label]) => <button key={instrument} disabled={!showDiagrams} className={viewState.instrument === instrument ? "active-button" : ""} onClick={() => set({ instrument })}>{t(label)}</button>)}</div>
          <div className="segmented-choice">{DIAGRAM_LAYOUTS.map(([layout, label]) => <button key={layout} disabled={!diagramsAvailable} className={viewState.diagramLayout === layout ? "active-button" : ""} onClick={() => set({ diagramLayout: layout })}>{t(label)}</button>)}</div>
        </section>
        <section>
          <h4>{t("toolbar.size")}</h4>
          <Stepper label={t("toolbar.lyricSize")} value={`${Math.round(viewState.zoom * 100)}%`} onDown={() => set({ zoom: Math.max(.75, Number((viewState.zoom - .1).toFixed(2))) })} onUp={() => set({ zoom: Math.min(3, Number((viewState.zoom + .1).toFixed(2))) })} canDown={viewState.zoom > .75} canUp={viewState.zoom < 3} />
          <Stepper label={t("toolbar.chordSize")} value={`${Math.round(viewState.chordScale * 100)}%`} onDown={() => set({ chordScale: Math.max(.7, Number((viewState.chordScale - .1).toFixed(1))) })} onUp={() => set({ chordScale: Math.min(3, Number((viewState.chordScale + .1).toFixed(1))) })} canDown={!lyricsOnly && viewState.chordScale > .7} canUp={!lyricsOnly && viewState.chordScale < 3} />
          <Stepper label={t("toolbar.diagramSize")} value={`${Math.round(viewState.diagramScale * 100)}%`} onDown={() => set({ diagramScale: Math.max(.7, Number((viewState.diagramScale - .1).toFixed(1))) })} onUp={() => set({ diagramScale: Math.min(1.6, Number((viewState.diagramScale + .1).toFixed(1))) })} canDown={showDiagrams && viewState.diagramScale > .7} canUp={showDiagrams && viewState.diagramScale < 1.6} />
        </section>
      </ToolMenu>
      <button className={`auto-scroll-button ${autoScrolling ? "active-button" : ""}`} onClick={(event) => { event.stopPropagation(); onToggleAutoScroll(); }}>{t(autoScrolling ? "toolbar.pauseScroll" : "toolbar.autoScroll")}</button>
      <button className={`focus-button ${focusMode ? "active-button" : ""}`} aria-pressed={focusMode} title={t(focusMode ? "toolbar.exitFullscreenTitle" : "toolbar.fullscreenTitle")} onClick={(event) => { event.stopPropagation(); onToggleFocus(); }}>{t(focusMode ? "toolbar.exitFullscreen" : "toolbar.fullscreen")}</button>
    </div>
  );
}

function ToolMenu({ label, summary, open, onToggle, onClose, children }: { label: string; summary: string; open: boolean; onToggle: () => void; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <div className={`tool-menu ${open ? "open" : ""}`}>
      <button className="tool-menu-trigger" aria-expanded={open} aria-haspopup="dialog" onClick={onToggle}><span>{label}</span><strong>{summary}</strong><i aria-hidden="true" /></button>
      {open && <>
        {/* Swallows the click that closes the menu so it never reaches a chord underneath. */}
        <div className="tool-menu-backdrop" onClick={(event) => { event.stopPropagation(); onClose(); }} />
        <div className="tool-menu-panel" role="dialog" aria-label={label}>{children}</div>
      </>}
    </div>
  );
}

function Stepper({ label, value, onDown, onUp, canDown, canUp }: { label: string; value: ReactNode; onDown: () => void; onUp: () => void; canDown: boolean; canUp: boolean }) {
  return (
    <div className="menu-stepper">
      <span>{label}</span>
      <button aria-label={t("toolbar.decrease", { label })} disabled={!canDown} onClick={onDown}>−</button>
      <output aria-live="polite">{value}</output>
      <button aria-label={t("toolbar.increase", { label })} disabled={!canUp} onClick={onUp}>＋</button>
    </div>
  );
}
