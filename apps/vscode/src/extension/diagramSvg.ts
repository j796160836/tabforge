import type { ChordVoicing } from "@tabforge/core/types";

/**
 * Standalone SVG of a chord diagram for hovers, where the preview's stylesheet is unavailable.
 * Same geometry as the webview ChordDiagram, with colors inlined on a light card.
 */
export function chordDiagramSvg(voicing: ChordVoicing, scale = 1.4): string {
  const strings = voicing.tuning.length;
  const top = 34;
  const left = 22;
  const stringGap = 16;
  const fretGap = 16;
  const dotRadius = 5.5;
  const neckWidth = stringGap * (strings - 1);
  const viewWidth = left * 2 + neckWidth;
  const viewHeight = top + fretGap * 5 + 22;
  const ink = "#20201e";
  const accent = "#d9653b";
  const parts: string[] = [
    `<rect width="${viewWidth}" height="${viewHeight}" rx="8" fill="#fcfbf8"/>`,
    `<text x="${viewWidth / 2}" y="16" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="${ink}">${escapeXml(voicing.chord)}</text>`,
  ];
  if (voicing.baseFret > 1) parts.push(`<text x="2" y="${top + fretGap - 4}" font-family="sans-serif" font-size="8" fill="#77746d">${voicing.baseFret}fr</text>`);
  for (let string = 0; string < strings; string += 1) {
    const x = left + string * stringGap;
    parts.push(`<line x1="${x}" x2="${x}" y1="${top}" y2="${top + fretGap * 5}" stroke="${ink}" stroke-opacity=".65"/>`);
  }
  for (let fret = 0; fret <= 5; fret += 1) {
    const nut = fret === 0 && voicing.baseFret === 1;
    const y = top + fret * fretGap;
    parts.push(`<line x1="${left}" x2="${left + neckWidth}" y1="${y}" y2="${y}" stroke="${ink}" stroke-width="${nut ? 3 : 1}" stroke-opacity="${nut ? 1 : .65}"/>`);
  }
  for (const barre of voicing.barres ?? []) {
    const covered = voicing.frets.flatMap((fret, string) => fret === barre ? [string] : []);
    if (covered.length < 2) continue;
    const from = left + covered[0] * stringGap;
    const to = left + covered[covered.length - 1] * stringGap;
    parts.push(`<rect x="${from - dotRadius}" y="${top + (barre - .5) * fretGap - dotRadius}" width="${to - from + dotRadius * 2}" height="${dotRadius * 2}" rx="${dotRadius}" fill="${accent}"/>`);
  }
  voicing.frets.forEach((fret, string) => {
    const x = left + string * stringGap;
    if (fret === -1) parts.push(`<text x="${x}" y="${top - 5}" text-anchor="middle" font-family="sans-serif" font-size="9" fill="#77746d">×</text>`);
    else if (fret === 0) parts.push(`<circle cx="${x}" cy="${top - 8}" r="${dotRadius - 1.5}" fill="none" stroke="${ink}"/>`);
    else {
      const y = top + (fret - .5) * fretGap;
      parts.push(`<circle cx="${x}" cy="${y}" r="${dotRadius}" fill="${accent}"/>`);
      if (voicing.fingers[string] > 0) parts.push(`<text x="${x}" y="${y + 3}" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#fff">${voicing.fingers[string]}</text>`);
    }
  });
  voicing.tuning.forEach((note, string) => {
    parts.push(`<text x="${left + string * stringGap}" y="${top + fretGap * 5 + 14}" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#77746d">${note}</text>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${viewWidth * scale}" height="${viewHeight * scale}" viewBox="0 0 ${viewWidth} ${viewHeight}">${parts.join("")}</svg>`;
}

export function svgDataUri(svg: string) {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
