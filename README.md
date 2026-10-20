# TabForge 譜匠

**English** · [繁體中文](README.zh-TW.md)

A file-first, fully offline guitar score editor and viewer built around plain-text ChordPro.
React 19 front end, Tauri 2 native shell, SQLite for the personal index and preferences.

## Implemented

- ChordPro metadata, sections, comments, inline chords, and preservation of unknown directives
- Chord parsing, 12-semitone transposition, slash bass, enharmonic spelling, and Nashville numbers
- CodeMirror raw-text editor alongside a Tiptap visual editor
- Live preview, recently used chords, and built-in EADGBE chord diagrams
- Library search, tag filtering, sorting, import, export, and a print layout
- Per-song transposition, capo, font size, display mode, and auto-scroll preferences
- Tauri desktop folder scanning, SHA-256 conflict detection, and near-atomic writes
- Cross-device sync through any OS sync folder (iCloud Drive, Dropbox, OneDrive, Syncthing): file watching, three-way merges, and conflict copies
- SQLite migrations: score index, FTS5, reading state, chord fingerings, drafts, and sync state
- Responsive desktop, tablet, and phone layouts with dark mode
- Browser fallback, so the front end can be developed without Rust installed

## Repository layout

An npm workspaces monorepo; the shared packages are consumed as TypeScript source, with no build step.

| Path | Package | Contents |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | ChordPro parsing, transposition, capo, chord voicings, merge and sync |
| `packages/viewer` | `@tabforge/viewer` | React score viewer, chord diagrams, viewer toolbar, chord drawer and `viewer.css` |
| `apps/app` | `@tabforge/app` | The React + Tauri app (desktop, Android, iOS) |
| `apps/vscode` | `tabforge` | The VS Code extension: ChordPro language support and the live score preview |

The app is released on `app-v*` tags and the extension on `vscode-v*` tags; see `docs/RELEASE.md`.

## Development

Requires Node.js 22.12 or newer. The project pins 22.17.1 in [`.nvmrc`](.nvmrc) — run `nvm use` to switch.

```bash
npm install
npm run dev
npm test
npm run build   # every workspace that has a build script
```

Native Tauri development needs the Rust stable toolchain:

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

For Android and iOS setup and packaging, install each platform's toolchain per the official
Tauri 2 documentation. iOS must be built on macOS with Xcode.

### Android

Install Android Studio, then use the SDK Manager to install the Android SDK Platform,
Platform-Tools, Build-Tools, Command-line Tools, and the NDK (Side by side). Set `JAVA_HOME`,
`ANDROID_HOME`, and `NDK_HOME`, then run:

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS (macOS only)

Install the full Xcode, CocoaPods, and the Rust iOS targets, then run:

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

On mobile, `$APPDATA/songs` is the primary library. Files imported through the system document
picker — `content://` on Android, `file://` on iOS — are copied into the sandbox; exports are
written back to the location the user chooses in the system picker.

## Data strategy

- Windows, macOS, Linux: the user picks a score folder, and each song is a standalone `.cho` file.
- Android, iOS: the app sandbox is primary, with import and export through the document picker.
- SQLite is not the source of truth for scores; it holds only the index, full-text search,
  preferences, and recovery data.
- Browser development mode uses localStorage to emulate the file and preference services.

## Sync

Put the score folder inside any OS sync folder to share it between devices — no custom backend.
On desktop, the app watches the folder and reconciles each changed file against the last version
it read (kept in `file_sync_state.base_source`):

- Changed elsewhere, no local edits: reload it.
- Both sides edited different lines: three-way merge and save the result.
- Both sides edited the same lines: keep the file as it is on disk and save the local edits as
  `<title>（衝突副本 <date time>）.cho`, marked with `{x-conflict-of: <original id>}`.
- Deleted elsewhere: drop it, or recreate it if local edits were still unsaved.

Conflict copies made by sync tools themselves (same `{x-app-id}` as the original) are detected too.
Opening a conflict copy offers to replace the original with it or to delete it.

## License

TabForge 譜匠 is **dual-licensed**:

| License | Who it is for | Terms |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | Open source, personal, evaluation, and internal use | Derivative works, and modified versions offered over a network, must release complete source under AGPLv3 |
| Commercial | Anyone who cannot accept the AGPL obligations | Available on paid terms, with no obligation to publish source |

If AGPLv3 does not fit your use case, a commercial license is available — see [LICENSING.md](LICENSING.md).

Copyright (C) 2026 Johnny Sung

This program is free software: you can redistribute it and/or modify it under the terms of
version 3 of the GNU Affero General Public License as published by the Free Software Foundation.
This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
See the GNU Affero General Public License for more details.
