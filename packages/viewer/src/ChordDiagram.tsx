import { t } from "@tabforge/core/i18n";
import type { ChordVoicing } from "@tabforge/core/types";

interface Props { voicing: ChordVoicing; compact?: boolean; scale?: number; showTitle?: boolean; }

export function ChordDiagram({ voicing, compact = false, scale = 1, showTitle = true }: Props) {
  const safeScale = Math.min(1.6, Math.max(.7, scale));
  const strings = voicing.tuning.length;
  const top = showTitle ? (compact ? 34 : 46) : (compact ? 16 : 24);
  const viewHeight = top + (compact ? 55 : 90) + 15;
  const height = viewHeight * safeScale;
  const left = compact ? 14 : 24;
  const stringGap = compact ? 10 : 16;
  const fretGap = compact ? 11 : 18;
  const dotRadius = compact ? 3.8 : 5.5;
  const neckWidth = stringGap * (strings - 1);
  const viewWidth = left * 2 + neckWidth;
  const width = viewWidth * safeScale;
  return (
    <svg className="chord-diagram" width={width} height={height} viewBox={`0 0 ${viewWidth} ${viewHeight}`} role="img" aria-label={t("diagram.label", { chord: voicing.chord })}>
      {showTitle && <text x={viewWidth / 2} y={compact ? 12 : 17} textAnchor="middle" className="diagram-title">{voicing.chord}</text>}
      {voicing.baseFret > 1 && <text x="2" y={top + fretGap} className="base-fret">{voicing.baseFret}fr</text>}
      {voicing.tuning.map((_, string) => (
        <line key={`s${string}`} x1={left + string * stringGap} x2={left + string * stringGap} y1={top} y2={top + fretGap * 5} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((fret) => (
        <line key={`f${fret}`} x1={left} x2={left + neckWidth} y1={top + fret * fretGap} y2={top + fret * fretGap} className={fret === 0 && voicing.baseFret === 1 ? "nut" : ""} />
      ))}
      {(voicing.barres ?? []).map((barre) => {
        const covered = voicing.frets.flatMap((fret, string) => fret === barre ? [string] : []);
        if (covered.length < 2) return null;
        const from = left + covered[0] * stringGap;
        const to = left + covered[covered.length - 1] * stringGap;
        return <rect key={`b${barre}`} x={from - dotRadius} y={top + (barre - .5) * fretGap - dotRadius} width={to - from + dotRadius * 2} height={dotRadius * 2} rx={dotRadius} className="finger-dot barre" />;
      })}
      {voicing.frets.map((fret, string) => {
        const x = left + string * stringGap;
        if (fret === -1) return <text key={string} x={x} y={top - 5} textAnchor="middle" className="string-state">×</text>;
        if (fret === 0) return <circle key={string} cx={x} cy={top - 8} r={dotRadius - 1.5} className="open-string" />;
        const displayFret = voicing.baseFret > 1 ? fret : fret;
        return <g key={string}><circle cx={x} cy={top + (displayFret - .5) * fretGap} r={dotRadius} className="finger-dot" />{!compact && voicing.fingers[string] > 0 && <text x={x} y={top + (displayFret - .5) * fretGap + 3} textAnchor="middle" className="finger-number">{voicing.fingers[string]}</text>}</g>;
      })}
    </svg>
  );
}
