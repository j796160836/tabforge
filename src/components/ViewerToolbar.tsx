import { useEffect, useState, type ReactNode } from "react";
import { ALL_KEYS, keyAt, pitchDistance } from "../domain/transpose";
import type { DiagramLayout, SongMetadata, SongViewState } from "../domain/types";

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
}

const DIAGRAM_LAYOUTS: Array<[DiagramLayout, string]> = [["none", "不顯示"], ["inline", "和弦下方"], ["right", "右側"], ["bottom", "下方"]];

export function ViewerToolbar({ metadata, viewState, onChange, lastPlayed, autoScrolling, onToggleAutoScroll }: Props) {
  const [openMenu, setOpenMenu] = useState<Menu | null>(null);
  const playKey = keyAt(metadata.key, viewState.transpose);
  const shapeKey = keyAt(playKey, -viewState.capo);
  const toggle = (menu: Menu) => setOpenMenu((current) => current === menu ? null : menu);
  const close = () => setOpenMenu(null);
  const set = (patch: Partial<SongViewState>) => onChange((state) => ({ ...state, ...patch }));
  const setKey = (key: string) => set({ transpose: pitchDistance(metadata.key, key) });
  const setCapo = (capo: number) => set({ capo: Math.min(12, Math.max(0, capo)) });

  const presets: Array<{ label: string; key: string; capo?: number; transpose?: number }> = [
    { label: "原調", key: metadata.originalKey },
    { label: "男調", key: metadata.maleKey },
    { label: "女調", key: metadata.femaleKey },
  ].filter((preset) => preset.key);
  if (lastPlayed) presets.push({ label: "上次彈奏", key: keyAt(metadata.key, lastPlayed.transpose), transpose: lastPlayed.transpose, capo: lastPlayed.capo });

  return (
    <div className="viewer-tools">
      <ToolMenu label="調性" summary={`${playKey} 調${viewState.capo ? ` · Capo ${viewState.capo}` : ""}`} open={openMenu === "key"} onToggle={() => toggle("key")} onClose={close}>
        <section>
          <h4>移調<small>原譜 {metadata.key} 調</small></h4>
          <div className="key-stepper">
            <button aria-label="降半音" onClick={() => set({ transpose: viewState.transpose - 1 })}>−</button>
            <output aria-live="polite">{playKey}<small>{viewState.transpose > 0 ? `+${viewState.transpose}` : viewState.transpose || "原譜"}</small></output>
            <button aria-label="升半音" onClick={() => set({ transpose: viewState.transpose + 1 })}>＋</button>
          </div>
          <div className="key-grid">{ALL_KEYS.map((key) => <button key={key} className={key === playKey ? "active-button" : ""} onClick={() => setKey(key)}>{key}</button>)}</div>
        </section>
        {presets.length > 0 && <section>
          <h4>快選</h4>
          <div className="preset-list">{presets.map((preset) => {
            const active = preset.transpose === undefined
              ? pitchDistance(preset.key, playKey) === 0
              : preset.transpose === viewState.transpose && preset.capo === viewState.capo;
            return <button key={preset.label} className={active ? "active-button" : ""} onClick={() => preset.transpose === undefined ? setKey(preset.key) : set({ transpose: preset.transpose, capo: preset.capo })}>
              <small>{preset.label}</small><strong>{preset.key}</strong>{preset.capo ? <small>Capo {preset.capo}</small> : null}
            </button>;
          })}</div>
        </section>}
        <section>
          <h4>Capo<small>建議 {metadata.capo || "不夾"}</small></h4>
          <Stepper label="Capo" value={viewState.capo || "不夾"} onDown={() => setCapo(viewState.capo - 1)} onUp={() => setCapo(viewState.capo + 1)} canDown={viewState.capo > 0} canUp={viewState.capo < 12} />
          {viewState.capo > 0 && <p className="capo-hint">實際 {playKey} 調 · 按 {shapeKey} 指型</p>}
        </section>
      </ToolMenu>
      <ToolMenu label="顯示" summary={viewState.displayMode === "degree" ? "級數" : "和弦名稱"} open={openMenu === "display"} onToggle={() => toggle("display")} onClose={close}>
        <section>
          <h4>和弦標示</h4>
          <div className="segmented-choice">{([["name", "和弦名稱"], ["degree", "級數"]] as const).map(([mode, label]) => <button key={mode} className={viewState.displayMode === mode ? "active-button" : ""} onClick={() => set({ displayMode: mode })}>{label}</button>)}</div>
        </section>
        <section>
          <h4>和弦圖</h4>
          <div className="segmented-choice">{DIAGRAM_LAYOUTS.map(([layout, label]) => <button key={layout} className={viewState.diagramLayout === layout ? "active-button" : ""} onClick={() => set({ diagramLayout: layout })}>{label}</button>)}</div>
        </section>
        <section>
          <h4>字級</h4>
          <Stepper label="歌詞字級" value={`${Math.round(viewState.zoom * 100)}%`} onDown={() => set({ zoom: Math.max(.75, Number((viewState.zoom - .1).toFixed(2))) })} onUp={() => set({ zoom: Math.min(1.6, Number((viewState.zoom + .1).toFixed(2))) })} canDown={viewState.zoom > .75} canUp={viewState.zoom < 1.6} />
          <Stepper label="和弦字級" value={`${Math.round(viewState.chordScale * 100)}%`} onDown={() => set({ chordScale: Math.max(.7, Number((viewState.chordScale - .1).toFixed(1))) })} onUp={() => set({ chordScale: Math.min(1.6, Number((viewState.chordScale + .1).toFixed(1))) })} canDown={viewState.chordScale > .7} canUp={viewState.chordScale < 1.6} />
          <Stepper label="和弦圖大小" value={`${Math.round(viewState.diagramScale * 100)}%`} onDown={() => set({ diagramScale: Math.max(.7, Number((viewState.diagramScale - .1).toFixed(1))) })} onUp={() => set({ diagramScale: Math.min(1.6, Number((viewState.diagramScale + .1).toFixed(1))) })} canDown={viewState.diagramLayout !== "none" && viewState.diagramScale > .7} canUp={viewState.diagramLayout !== "none" && viewState.diagramScale < 1.6} />
        </section>
      </ToolMenu>
      <button className={`auto-scroll-button ${autoScrolling ? "active-button" : ""}`} onClick={(event) => { event.stopPropagation(); onToggleAutoScroll(); }}>{autoScrolling ? "暫停捲動" : "自動捲動"}</button>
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
      <button aria-label={`${label}減少`} disabled={!canDown} onClick={onDown}>−</button>
      <output aria-live="polite">{value}</output>
      <button aria-label={`${label}增加`} disabled={!canUp} onClick={onUp}>＋</button>
    </div>
  );
}
