import { useState, type ReactNode } from "react";
import { findVoicings, instrumentName } from "@tabforge/core/chords";
import { t } from "@tabforge/core/i18n";
import type { Instrument } from "@tabforge/core/types";
import { ChordDiagram } from "./ChordDiagram";
import { useLocale } from "./i18n";

interface Props {
  chord: string;
  instrument: Instrument;
  onClose: () => void;
  /** Shown under the "no fingering yet" message when the chord has no known voicing. */
  emptyAction?: ReactNode;
}

/** Side drawer with a chord's preferred voicing, its fret per string, and the other voicings to pick from. */
export function ChordDrawer({ chord, instrument, onClose, emptyAction }: Props) {
  useLocale();
  const voicings = findVoicings(chord, instrument);
  const [choice, setChoice] = useState(0);
  const voicing = voicings[choice] ?? voicings[0];
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="chord-drawer" onClick={(event) => event.stopPropagation()}>
        <button className="drawer-close" onClick={onClose} aria-label={t("common.close")}>×</button>
        <div className="eyebrow">{t("drawer.eyebrow", { instrument: instrumentName(instrument) })}</div>
        <h2>{chord}</h2>
        {voicing ? <>
          <ChordDiagram voicing={voicing} />
          <p>{voicing.name}</p>
          <div className="string-list">{[...voicing.tuning].reverse().map((note, index) => {
            const fret = [...voicing.frets].reverse()[index];
            return <span key={index}>{note}<strong>{fret < 0 ? "×" : fret > 0 ? fret + voicing.baseFret - 1 : 0}</strong></span>;
          })}</div>
        </> : <div className="no-voicing"><span>⌁</span><p>{t("drawer.noVoicing")}</p>{emptyAction}</div>}
        {voicings.length > 1 && <>
          <h3>{t("drawer.others")}</h3>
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
