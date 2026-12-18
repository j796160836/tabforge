<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="TabForge app icon" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>Your guitar songbook, as plain-text files you own.</strong><br />
  A file-first, fully offline ChordPro editor and viewer for Windows, macOS, Linux, Android, and iOS.<br />
  No account, no server, no lock-in.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-8a5a3c" /></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android%20%7C%20iOS-6b4a30" />
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-24c8db" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb" />
  <a href="https://j796160836.github.io/tabforge/"><img alt="Website" src="https://img.shields.io/badge/website-j796160836.github.io%2Ftabforge-d9653b" /></a>
</p>

<p align="center">
  <strong>English</strong> ·
  <a href="README.zh-Hans.md">简体中文</a> ·
  <a href="README.zh-Hant.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.pt-BR.md">Português (Brasil)</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <img src="docs/images/play-light.png" alt="TabForge play view: a song with inline chords, key and capo details, and the library sidebar" width="820" />
</p>

> Every song is a standalone `.cho` file in a folder you choose. TabForge reads and writes those
> files directly; its SQLite database is only an index. Put the folder in iCloud Drive, Dropbox,
> OneDrive, or Syncthing and your songbook follows you to every device.
>
> The interface is available in 12 languages and follows your system language; you can switch it in the library sidebar.

---

## Features

### Play

- **Transpose and capo**: shift a song by any of 12 semitones, set a capo, and switch between
  chord names and Nashville numbers. Slash bass and enharmonic spelling follow the key.
- **Suggested keys**: original key, suggested male and female keys, time signature, and tempo
  at the top of every song.
- **Chord diagrams**: tap any chord for its EADGBE fingering and alternative voicings.
- **Hands-free reading**: auto-scroll, full screen, and per-song font size and display mode,
  remembered for each song.
- **Print**: a clean print layout for paper copies.

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="Chord drawer showing the Em7 fingering and alternative voicings" width="760" />
</p>

### Write

- **Two editors**: a CodeMirror raw ChordPro editor alongside a Tiptap visual editor.
- **Live preview**: the rendered score updates as you type.
- **Recent chords**: insert chords you have just used with one tap.
- **Song details panel**: edit title, artist, keys, time, tempo, capo, and tags without touching directives.
- **Lossless ChordPro**: metadata, sections, comments, and inline chords are parsed, and unknown
  directives are preserved.

<p align="center">
  <img src="docs/images/editor.png" alt="Editor with ChordPro source, live preview, and song details side by side" width="760" />
</p>

### Library

- **Search**: full-text search across titles, artists, and lyrics (SQLite FTS5).
- **Organize**: tag filters and sorting by recently opened, recently modified, or title.
- **Import and export**: bring `.cho` files in and write them anywhere you like.
- **Open with**: `.cho`, `.chordpro`, and `.crd` files open in TabForge from the file manager or share sheet.

### Sync

- **Any sync folder**: iCloud Drive, Dropbox, OneDrive, Syncthing — no custom backend.
- **Three-way merge**: edits made on different devices are merged line by line.
- **Conflict copies**: when both sides changed the same lines, nothing is lost; your edits are
  saved as a separate copy you can compare and resolve.

### Every screen

- Responsive desktop, tablet, and phone layouts.
- Light, dark, and e-ink themes.

<p align="center">
  <img src="docs/images/play-dark.png" alt="Play view in the dark theme" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="Phone library view" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="Phone editor in the dark theme" width="280" /></td>
  </tr>
</table>

---

## Platforms

| Platform | Library location |
| --- | --- |
| Windows, macOS, Linux | Any folder you pick; each song is a `.cho` file |
| iOS | App sandbox by default, or any folder in the Files app (iCloud Drive, Google Drive, …) |
| Android | App sandbox by default, or a Storage Access Framework folder (local storage, Syncthing, …) |
| VS Code | The `tabforge` extension: ChordPro language support and live score preview |

App releases are tagged `app-v*` and extension releases `vscode-v*`; see [`docs/RELEASE.md`](docs/RELEASE.md).

---

## Building from source

Requires Node.js 22.12 or newer. The project pins 22.17.1 in [`.nvmrc`](.nvmrc) — run `nvm use` to switch.

```bash
npm install
npm run dev     # front end in the browser, no Rust needed
npm test
npm run build   # every workspace that has a build script
npm run site    # the website (apps/website) at http://localhost:1430/tabforge/
```

The browser dev mode uses localStorage to emulate the file and preference services, so the front
end can be developed without Rust installed.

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

### Repository layout

An npm workspaces monorepo; the shared packages are consumed as TypeScript source, with no build step.

| Path | Package | Contents |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | ChordPro parsing, transposition, capo, chord voicings, merge and sync |
| `packages/viewer` | `@tabforge/viewer` | React score viewer, chord diagrams, viewer toolbar, chord drawer and `viewer.css` |
| `apps/app` | `@tabforge/app` | The React + Tauri app (desktop, Android, iOS) |
| `apps/vscode` | `tabforge` | The VS Code extension: ChordPro language support and the live score preview |
| `apps/website` | `@tabforge/website` | The website: landing page, live score demo and downloads, prerendered in 12 languages and deployed to GitHub Pages |

---

## How it works

### Data strategy

- Windows, macOS, Linux: the user picks a score folder, and each song is a standalone `.cho` file.
- Android, iOS: the app sandbox by default, or a bound folder (iCloud Drive, Files providers, SAF
  trees). Binding a folder offers to copy the songs in the sandbox into it.
- SQLite is not the source of truth for scores; it holds only the index, full-text search,
  preferences, and recovery data (migrations cover the score index, FTS5, reading state, chord
  fingerings, drafts, and sync state).
- Desktop writes are near-atomic, with SHA-256 conflict detection.

### Mobile library folder

On mobile, `$APPDATA/songs` is the default library. The user can bind a folder instead ("綁定歌本資料夾"),
which then holds the library just as on desktop. The folder-access code is the local plugin in
`apps/app/src-tauri/plugins/library-folder`:

- iOS: any folder from the Files app — iCloud Drive, or a provider such as Google Drive that offers
  folders there. It is remembered as a security-scoped bookmark; songs that iCloud has not
  downloaded yet are requested before each scan.
- Android: a Storage Access Framework tree (`content://`), kept with a persistable read/write grant.
  The Google Drive and Dropbox apps do not offer folder trees to other apps, so on Android pick local
  storage, a Syncthing folder, or a provider that supports `ACTION_OPEN_DOCUMENT_TREE`.

Files imported through the system document picker are copied into the current library; exports are
written back to the location the user chooses in the system picker.

### Open with

`.cho`, `.chordpro`, and `.crd` are registered with the OS (`bundle.fileAssociations`, plus
`Info.ios.plist` and extra Android intent filters for providers that report plain text or
`application/octet-stream`). Opening one — double-click, "Open with", or the share sheet — asks
whether to copy it into the library or open it in place. Opened in place, edits are saved back to
the original file and it is not added to the library. If the library already has a song with the
same `{x-app-id}`, the dialog offers that song instead. On Windows and Linux a second launch hands
its files to the running window (single instance).

### Sync

Put the score folder inside any OS sync folder to share it between devices — no custom backend.
On desktop, the app watches the folder. On mobile, where there is no reliable file watching, it
rescans a bound folder when the app returns to the foreground and every 30 seconds while it is
open. Either way, each changed file is reconciled against the last version the app read (kept in
`file_sync_state.base_source`):

- Changed elsewhere, no local edits: reload it.
- Both sides edited different lines: three-way merge and save the result.
- Both sides edited the same lines: keep the file as it is on disk and save the local edits as
  `<title>（衝突副本 <date time>）.cho`, marked with `{x-conflict-of: <original id>}`.
- Deleted elsewhere: drop it, or recreate it if local edits were still unsaved.

Conflict copies made by sync tools themselves (same `{x-app-id}` as the original) are detected too.
Opening a conflict copy offers to replace the original with it or to delete it.

---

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
