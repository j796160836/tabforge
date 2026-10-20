# TabForge 譜匠 for VS Code

**English** · 繁體中文說明請見 `README.zh-TW.md`

Edit plain-text ChordPro guitar scores in VS Code with the live score view of
TabForge 譜匠: transposition, capo and tune-down,
chord diagrams for guitar and ukulele, and diagnostics as you type.

## Features

- **ChordPro language** for `.cho`, `.chordpro`, `.chopro` and `.crd`: syntax highlighting,
  folding of sections, snippets (`song`, `verse`, `chorus`, `bridge`, `tab`, `comment`) and an
  outline of the song's sections.
- **Live score preview** (`Ctrl/Cmd+K V`, or the preview button in the editor title):
  - Key menu: transpose by semitone or pick a key, quick presets for the original, male,
    female and last-played keys, capo 1–12 and half / whole step tune-down.
  - Display menu: chord names, Nashville degrees or lyrics only; chord diagrams under each
    chord, beside or below the score, for guitar or ukulele; lyric, chord and diagram sizes.
  - Auto-scroll and a full-screen playing mode.
  - Click a chord for its fingering and alternative voicings.
  - The preview follows the editor cursor; double-click a line in the preview to jump to it in
    the source.
  - View settings are remembered per song (by `{x-app-id}`, or by file when the song has none).
  - Follows the VS Code color theme, or use TabForge's paper, dark or e-ink theme.
- **Hover a chord** to see up to three diagrams.
- **Completion** of chords inside `[` (chords already in the song first) and of directives
  after `{`.
- **Diagnostics** for unknown chords and directives, and quick fixes when `{capo}` and
  `{x-tune-down}` disagree.
- **Commands**: *TabForge: Transpose Up / Down a Semitone* and *Transpose to Key…* rewrite the
  chords of the selection, or of the whole song together with its `{key}`;
  *TabForge: New Song* opens a new song from the template.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `tabforge.preview.theme` | `auto` | `auto` follows VS Code; `light`, `dark` or `eink`. |
| `tabforge.preview.instrument` | `guitar` | Instrument for hover diagrams and for songs not yet previewed. |
| `tabforge.preview.scrollSync` | `true` | Scroll the preview to the line under the cursor. |

## Development

The extension lives in `apps/vscode` of the TabForge monorepo and shares the ChordPro domain
(`@tabforge/core`) and the score viewer (`@tabforge/viewer`) with the app. Run these from the
repository root (Node.js 22.12 or newer; `nvm use` picks up `.nvmrc`):

```bash
npm install
npm run build -w tabforge             # bundles dist/extension.js and dist/webview.{js,css}
npm test                              # unit tests of every workspace, shared packages included
npm run test:integration -w tabforge  # runs the extension inside VS Code against samples/
npm run package -w tabforge           # builds apps/vscode/tabforge-<version>.vsix
```

Choose **Run VS Code Extension** in the Run and Debug view (or press `F5`) to launch an Extension
Development Host with the `samples/` folder open.

## License

AGPL-3.0-only, with a commercial license available. See `LICENSE` and `LICENSING.md`.
