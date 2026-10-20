import type { Instrument, SongViewState } from "@tabforge/core/types";

export type PreviewTheme = "auto" | "light" | "dark" | "eink";

export interface PreviewConfig {
  theme: PreviewTheme;
}

/** Transpose and capo the song was left at last time, or null on first play. */
export type LastPlayed = Pick<SongViewState, "transpose" | "capo"> | null;

/** Messages from the extension host to the preview webview. */
export type HostMessage =
  | { type: "init"; source: string; fileName: string; viewState: SongViewState; lastPlayed: LastPlayed; config: PreviewConfig }
  | { type: "update"; source: string; fileName: string }
  | { type: "config"; config: PreviewConfig }
  /** 0-based source line the editor cursor is on. */
  | { type: "reveal"; line: number };

/** Messages from the preview webview to the extension host. */
export type WebviewMessage =
  | { type: "ready" }
  | { type: "viewState"; viewState: SongViewState }
  /** Double-clicked score line: jump to that 0-based source line. */
  | { type: "openLine"; line: number };

export function defaultViewState(capo: number, instrument: Instrument): SongViewState {
  return { transpose: 0, capo, zoom: 1, chordScale: 1, diagramScale: 1, displayMode: "name", diagramLayout: "none", instrument, columns: 1, autoScrollSpeed: 16, scrollTop: 0 };
}
