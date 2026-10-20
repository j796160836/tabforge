import { useState, type ReactNode } from "react";
import { findVoicings } from "@tabforge/core/chords";
import type { Instrument } from "@tabforge/core/types";
import { ChordDiagram } from "./ChordDiagram";

interface Props {
  chord: string;
  instrument: Instrument;
  onClose: () => void;
  /** Shown under "尚未收錄這個按法" when the chord has no known voicing. */
  emptyAction?: ReactNode;
}

/** Side drawer with a chord's preferred voicing, its fret per string, and the other voicings to pick from. */
export function ChordDrawer({ chord, instrument, onClose, emptyAction }: Props) {
  const voicings = findVoicings(chord, instrument);
  const [choice, setChoice] = useState(0);
  const voicing = voicings[choice] ?? voicings[0];
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="chord-drawer" onClick={(event) => event.stopPropagation()}>
        <button className="drawer-close" onClick={onClose}>×</button>
        <div className="eyebrow">{instrument === "ukulele" ? "烏克麗麗" : "吉他"}和弦按法</div>
        <h2>{chord}</h2>
        {voicing ? <>
          <ChordDiagram voicing={voicing} />
          <p>{voicing.name}</p>
          <div className="string-list">{[...voicing.tuning].reverse().map((note, index) => {
            const fret = [...voicing.frets].reverse()[index];
            return <span key={index}>{note}<strong>{fret < 0 ? "×" : fret > 0 ? fret + voicing.baseFret - 1 : 0}</strong></span>;
          })}</div>
        </> : <div className="no-voicing"><span>⌁</span><p>尚未收錄這個按法</p>{emptyAction}</div>}
        {voicings.length > 1 && <>
          <h3>其他按法</h3>
          <div className="diagram-grid">{voicings.map((item, index) => (
            <button key={item.id} className={`voicing-choice${index === choice ? " active" : ""}`} onClick={() => setChoice(index)} title={item.name}>
              <ChordDiagram compact voicing={item} showTitle={false} />
            </button>
          ))}</div>
        </>}
      </aside>
    </div>
  );
}
