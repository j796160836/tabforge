<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="TabForge-Symbol" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>Dein Gitarren-Songbook – als Klartextdateien, die dir gehören.</strong><br />
  Ein dateibasierter, vollständig offline arbeitender ChordPro-Editor und -Viewer für Windows, macOS, Linux, Android und iOS.<br />
  Kein Konto, kein Server, kein Lock-in.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-8a5a3c" /></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android%20%7C%20iOS-6b4a30" />
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-24c8db" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb" />
  <a href="https://j796160836.github.io/tabforge/"><img alt="Website" src="https://img.shields.io/badge/website-j796160836.github.io%2Ftabforge-d9653b" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.zh-Hans.md">简体中文</a> ·
  <a href="README.zh-Hant.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <strong>Deutsch</strong> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.pt-BR.md">Português (Brasil)</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <img src="docs/images/play-light.png" alt="TabForge-Spielansicht: Inline-Akkorde, Tonart- und Kapodaster-Angaben sowie die Bibliotheks-Seitenleiste" width="820" />
</p>

> Jeder Song ist eine eigenständige `.cho`-Datei in einem Ordner deiner Wahl. TabForge liest und schreibt
> diese Dateien direkt; die SQLite-Datenbank ist nur ein Index. Leg den Ordner in iCloud Drive, Dropbox,
> OneDrive oder Syncthing, und dein Songbook ist auf jedem Gerät dabei.
>
> Die Oberfläche gibt es in 12 Sprachen; sie folgt der Systemsprache und lässt sich in der Bibliotheks-Seitenleiste umstellen.

---

## Funktionen

### Spielen

- **Transponieren und Kapodaster**: in jeden der 12 Halbtöne transponieren, einen Kapodaster setzen und zwischen Akkordnamen und Nashville-Zahlen wechseln. Slash-Bass und enharmonische Schreibweise folgen der Tonart.
- **Tonartvorschläge**: Originaltonart, Vorschläge für Männer- und Frauenstimme, Taktart und Tempo oben in jedem Song.
- **Akkorddiagramme**: Tippe auf einen Akkord, um seinen EADGBE-Griff und alternative Voicings zu sehen.
- **Freihändig lesen**: automatisches Scrollen, Vollbild sowie Schriftgröße und Anzeigemodus, die pro Song gespeichert werden.
- **Drucken**: ein aufgeräumtes Drucklayout für Papierausgaben.

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="Akkordleiste mit dem Em7-Griff und alternativen Voicings" width="760" />
</p>

### Schreiben

- **Zwei Editoren**: ein CodeMirror-Editor für rohes ChordPro neben einem visuellen Tiptap-Editor.
- **Live-Vorschau**: Die Noten aktualisieren sich beim Tippen.
- **Zuletzt verwendete Akkorde**: gerade benutzte Akkorde mit einem Tipp einfügen.
- **Song-Details**: Titel, Interpret, Tonarten, Taktart, Tempo, Kapodaster und Tags bearbeiten, ohne Direktiven anzufassen.
- **Verlustfreies ChordPro**: Metadaten, Abschnitte, Kommentare und Inline-Akkorde werden geparst, unbekannte Direktiven bleiben erhalten.

<p align="center">
  <img src="docs/images/editor.png" alt="Editor mit ChordPro-Quelltext, Live-Vorschau und Song-Details nebeneinander" width="760" />
</p>

### Bibliothek

- **Suche**: Volltextsuche über Titel, Interpreten und Liedtexte (SQLite FTS5).
- **Ordnen**: Tag-Filter und Sortierung nach zuletzt geöffnet, zuletzt geändert oder Titel.
- **Import und Export**: `.cho`-Dateien importieren und an beliebiger Stelle speichern.
- **Öffnen mit**: `.cho`-, `.chordpro`- und `.crd`-Dateien öffnen sich aus dem Dateimanager oder dem Teilen-Menü in TabForge.

### Synchronisierung

- **Jeder Sync-Ordner**: iCloud Drive, Dropbox, OneDrive, Syncthing – ohne eigenes Backend.
- **Drei-Wege-Merge**: Änderungen von verschiedenen Geräten werden zeilenweise zusammengeführt.
- **Konfliktkopien**: Haben beide Seiten dieselben Zeilen geändert, geht nichts verloren; deine Änderungen werden als separate Kopie gespeichert, die du vergleichen und auflösen kannst.

### Auf jedem Bildschirm

- Responsive Layouts für Desktop, Tablet und Smartphone.
- Helles, dunkles und E-Ink-Design.

<p align="center">
  <img src="docs/images/play-dark.png" alt="Spielansicht im dunklen Design" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="Bibliothek auf dem Smartphone" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="Editor auf dem Smartphone im dunklen Design" width="280" /></td>
  </tr>
</table>

---

## Plattformen

| Plattform | Speicherort der Bibliothek |
| --- | --- |
| Windows, macOS, Linux | Ein beliebiger Ordner; jeder Song ist eine `.cho`-Datei |
| iOS | Standardmäßig die App-Sandbox, oder ein beliebiger Ordner der Dateien-App (iCloud Drive, Google Drive, …) |
| Android | Standardmäßig die App-Sandbox, oder ein Storage-Access-Framework-Ordner (lokaler Speicher, Syncthing, …) |
| VS Code | Die Erweiterung `tabforge`: ChordPro-Sprachunterstützung und Live-Vorschau der Noten |

App-Releases werden mit `app-v*`, Erweiterungs-Releases mit `vscode-v*` getaggt; siehe [`docs/RELEASE.md`](docs/RELEASE.md).

---

## Aus dem Quellcode bauen

Erfordert Node.js 22.12 oder neuer. Das Projekt legt in [`.nvmrc`](.nvmrc) 22.17.1 fest – mit `nvm use` wechseln.

```bash
npm install
npm run dev     # Frontend im Browser, kein Rust nötig
npm test
npm run build   # alle Workspaces mit Build-Skript
```

Der Browser-Entwicklungsmodus emuliert Datei- und Einstellungsdienste über localStorage, sodass sich das Frontend ohne Rust entwickeln lässt.

Die native Tauri-Entwicklung benötigt die stabile Rust-Toolchain:

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Für Einrichtung und Paketierung unter Android und iOS installiere die Toolchain der jeweiligen Plattform gemäß der offiziellen Tauri-2-Dokumentation. iOS muss unter macOS mit Xcode gebaut werden.

### Android

Installiere Android Studio und über den SDK Manager Android SDK Platform, Platform-Tools, Build-Tools, Command-line Tools und das NDK (Side by side). Setze `JAVA_HOME`, `ANDROID_HOME` und `NDK_HOME` und führe dann aus:

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS (nur macOS)

Installiere das vollständige Xcode, CocoaPods und die Rust-iOS-Targets und führe dann aus:

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### Aufbau des Repositorys

Ein Monorepo mit npm Workspaces; die gemeinsamen Pakete werden als TypeScript-Quellcode eingebunden, ohne Build-Schritt.

| Pfad | Paket | Inhalt |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | ChordPro-Parsing, Transponieren, Kapodaster, Akkord-Voicings, Merge und Sync |
| `packages/viewer` | `@tabforge/viewer` | React-Notenansicht, Akkorddiagramme, Ansichts-Toolbar, Akkordleiste und `viewer.css` |
| `apps/app` | `@tabforge/app` | Die React- + Tauri-App (Desktop, Android, iOS) |
| `apps/vscode` | `tabforge` | Die VS-Code-Erweiterung: ChordPro-Sprachunterstützung und Live-Vorschau |

---

## Funktionsweise

### Datenstrategie

- Windows, macOS, Linux: Der Nutzer wählt einen Notenordner, und jeder Song ist eine eigenständige `.cho`-Datei.
- Android, iOS: standardmäßig die App-Sandbox oder ein verknüpfter Ordner (iCloud Drive, Dateien-Anbieter, SAF-Bäume). Beim Verknüpfen eines Ordners bietet die App an, die Songs aus der Sandbox dorthin zu kopieren.
- SQLite ist nicht die maßgebliche Quelle der Noten; es enthält nur Index, Volltextsuche, Einstellungen und Wiederherstellungsdaten (die Migrationen umfassen Notenindex, FTS5, Lesestatus, Akkordgriffe, Entwürfe und Sync-Status).
- Auf dem Desktop wird nahezu atomar geschrieben, mit Konflikterkennung per SHA-256.

### Bibliotheksordner auf Mobilgeräten

Auf Mobilgeräten ist `$APPDATA/songs` die Standardbibliothek. Stattdessen kann ein Ordner verknüpft werden (in der Oberfläche: „綁定歌本資料夾“), der dann wie auf dem Desktop die Bibliothek enthält. Der Ordnerzugriff steckt im lokalen Plugin `apps/app/src-tauri/plugins/library-folder`:

- iOS: ein beliebiger Ordner aus der Dateien-App – iCloud Drive oder ein Anbieter wie Google Drive, der dort Ordner bereitstellt. Er wird als security-scoped bookmark gespeichert; vor jedem Scan werden Songs angefordert, die iCloud noch nicht heruntergeladen hat.
- Android: ein Storage-Access-Framework-Baum (`content://`) mit dauerhafter Lese-/Schreibberechtigung. Die Apps von Google Drive und Dropbox stellen anderen Apps keine Ordnerbäume bereit; wähle unter Android daher lokalen Speicher, einen Syncthing-Ordner oder einen Anbieter, der `ACTION_OPEN_DOCUMENT_TREE` unterstützt.

Über die System-Dokumentauswahl importierte Dateien werden in die aktuelle Bibliothek kopiert; Exporte werden an den Ort geschrieben, den der Nutzer in der Systemauswahl festlegt.

### Öffnen mit

`.cho`, `.chordpro` und `.crd` sind beim Betriebssystem registriert (`bundle.fileAssociations`, dazu `Info.ios.plist` und zusätzliche Android-Intent-Filter für Anbieter, die Klartext oder `application/octet-stream` melden). Beim Öffnen – per Doppelklick, „Öffnen mit“ oder Teilen-Menü – fragt die App, ob die Datei in die Bibliothek kopiert oder direkt geöffnet werden soll. Direkt geöffnet, werden Änderungen in die Originaldatei gespeichert, und sie wird nicht zur Bibliothek hinzugefügt. Enthält die Bibliothek bereits einen Song mit derselben `{x-app-id}`, bietet der Dialog stattdessen diesen Song an. Unter Windows und Linux übergibt ein zweiter Start seine Dateien an das laufende Fenster (Single Instance).

### Synchronisierung

Leg den Notenordner in einen beliebigen Sync-Ordner des Betriebssystems, um ihn zwischen Geräten zu teilen – ohne eigenes Backend. Auf dem Desktop überwacht die App den Ordner. Auf Mobilgeräten, wo es keine zuverlässige Dateiüberwachung gibt, scannt sie einen verknüpften Ordner erneut, wenn die App in den Vordergrund kommt, und alle 30 Sekunden, solange sie geöffnet ist. In beiden Fällen wird jede geänderte Datei mit der zuletzt von der App gelesenen Version abgeglichen (gespeichert in `file_sync_state.base_source`):

- Anderswo geändert, keine lokalen Änderungen: neu laden.
- Beide Seiten haben verschiedene Zeilen geändert: Drei-Wege-Merge und Ergebnis speichern.
- Beide Seiten haben dieselben Zeilen geändert: Die Datei auf dem Datenträger bleibt unverändert, die lokalen Änderungen werden als `<Titel>（衝突副本 <Datum Uhrzeit>）.cho` gespeichert und mit `{x-conflict-of: <ursprüngliche ID>}` markiert.
- Anderswo gelöscht: entfernen, oder neu anlegen, falls noch ungespeicherte lokale Änderungen vorhanden waren.

Auch Konfliktkopien, die Sync-Werkzeuge selbst anlegen (gleiche `{x-app-id}` wie das Original), werden erkannt. Beim Öffnen einer Konfliktkopie kann man das Original damit ersetzen oder die Kopie löschen.

---

## Lizenz

TabForge 譜匠 ist **doppelt lizenziert**:

| Lizenz | Für wen | Bedingungen |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | Open-Source-, private, Evaluierungs- und interne Nutzung | Abgeleitete Werke und über ein Netzwerk angebotene geänderte Versionen müssen den vollständigen Quellcode unter AGPLv3 veröffentlichen |
| Kommerziell | Alle, die die AGPL-Pflichten nicht akzeptieren können | Gegen Bezahlung erhältlich, ohne Pflicht zur Veröffentlichung des Quellcodes |

Passt die AGPLv3 nicht zu deinem Anwendungsfall, ist eine kommerzielle Lizenz erhältlich – siehe [LICENSING.md](LICENSING.md).

Copyright (C) 2026 Johnny Sung

Dieses Programm ist freie Software: Sie können es unter den Bedingungen der Version 3 der GNU Affero General Public License, wie von der Free Software Foundation veröffentlicht, weitergeben und/oder verändern. Dieses Programm wird in der Hoffnung verbreitet, dass es nützlich ist, jedoch OHNE JEDE GEWÄHRLEISTUNG; sogar ohne die implizite Gewährleistung der MARKTREIFE oder der EIGNUNG FÜR EINEN BESTIMMTEN ZWECK. Einzelheiten finden Sie in der GNU Affero General Public License.
