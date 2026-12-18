<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="Icona di TabForge" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>Il tuo canzoniere per chitarra, in file di testo semplice che restano tuoi.</strong><br />
  Un editor e visualizzatore ChordPro basato sui file e completamente offline per Windows, macOS, Linux, Android e iOS.<br />
  Nessun account, nessun server, nessun vincolo.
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
  <a href="README.de.md">Deutsch</a> ·
  <strong>Italiano</strong> ·
  <a href="README.pt-BR.md">Português (Brasil)</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <img src="docs/images/play-light.png" alt="Vista di esecuzione di TabForge: accordi in linea, tonalità e capotasto, e la barra laterale della libreria" width="820" />
</p>

> Ogni brano è un file `.cho` indipendente in una cartella scelta da te. TabForge legge e scrive direttamente
> quei file; il database SQLite è solo un indice. Metti la cartella in iCloud Drive, Dropbox, OneDrive o
> Syncthing e il tuo canzoniere ti seguirà su ogni dispositivo.
>
> L'interfaccia è disponibile in 12 lingue e segue la lingua di sistema; puoi cambiarla nella barra laterale della libreria.

---

## Funzionalità

### Suonare

- **Trasposizione e capotasto**: trasponi in uno qualsiasi dei 12 semitoni, imposta un capotasto e passa dai nomi degli accordi ai numeri Nashville. Il basso con barra (slash bass) e la grafia enarmonica seguono la tonalità.
- **Tonalità suggerite**: tonalità originale, suggerimenti per voce maschile e femminile, tempo in chiave e velocità in cima a ogni brano.
- **Diagrammi degli accordi**: tocca un accordo per vederne la diteggiatura EADGBE e i voicing alternativi.
- **Lettura a mani libere**: scorrimento automatico, schermo intero, dimensione del carattere e modalità di visualizzazione ricordate per ogni brano.
- **Stampa**: un layout di stampa pulito per le copie su carta.

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="Pannello degli accordi con la diteggiatura di Em7 e i voicing alternativi" width="760" />
</p>

### Scrivere

- **Due editor**: un editor CodeMirror per il ChordPro grezzo accanto a un editor visuale Tiptap.
- **Anteprima dal vivo**: lo spartito si aggiorna mentre scrivi.
- **Accordi recenti**: inserisci con un tocco gli accordi appena usati.
- **Pannello dei dettagli**: modifica titolo, artista, tonalità, tempo in chiave, velocità, capotasto e tag senza toccare le direttive.
- **ChordPro senza perdite**: metadati, sezioni, commenti e accordi in linea vengono analizzati, e le direttive sconosciute sono conservate.

<p align="center">
  <img src="docs/images/editor.png" alt="Editor con il sorgente ChordPro, l'anteprima dal vivo e i dettagli del brano affiancati" width="760" />
</p>

### Libreria

- **Ricerca**: ricerca full-text in titoli, artisti e testi (SQLite FTS5).
- **Organizzazione**: filtri per tag e ordinamento per apertura recente, modifica recente o titolo.
- **Importa ed esporta**: importa file `.cho` e salvali dove preferisci.
- **Apri con**: i file `.cho`, `.chordpro` e `.crd` si aprono in TabForge dal gestore file o dal menu di condivisione.

### Sincronizzazione

- **Qualsiasi cartella sincronizzata**: iCloud Drive, Dropbox, OneDrive, Syncthing, senza backend dedicato.
- **Unione a tre vie**: le modifiche fatte su dispositivi diversi vengono unite riga per riga.
- **Copie di conflitto**: se entrambe le parti hanno cambiato le stesse righe non si perde nulla; le tue modifiche vengono salvate in una copia separata da confrontare e risolvere.

### Su ogni schermo

- Layout adattivi per desktop, tablet e telefono.
- Temi chiaro, scuro ed e-ink.

<p align="center">
  <img src="docs/images/play-dark.png" alt="Vista di esecuzione con il tema scuro" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="Libreria sul telefono" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="Editor sul telefono con il tema scuro" width="280" /></td>
  </tr>
</table>

---

## Piattaforme

| Piattaforma | Posizione della libreria |
| --- | --- |
| Windows, macOS, Linux | Qualsiasi cartella; ogni brano è un file `.cho` |
| iOS | La sandbox dell'app per impostazione predefinita, o qualsiasi cartella dell'app File (iCloud Drive, Google Drive, …) |
| Android | La sandbox dell'app per impostazione predefinita, o una cartella Storage Access Framework (memoria locale, Syncthing, …) |
| VS Code | L'estensione `tabforge`: supporto del linguaggio ChordPro e anteprima dal vivo dello spartito |

Le release dell'app usano il tag `app-v*` e quelle dell'estensione `vscode-v*`; vedi [`docs/RELEASE.md`](docs/RELEASE.md).

---

## Compilare dai sorgenti

Serve Node.js 22.12 o successivo. Il progetto fissa la 22.17.1 in [`.nvmrc`](.nvmrc): esegui `nvm use` per passarci.

```bash
npm install
npm run dev     # front end nel browser, senza Rust
npm test
npm run build   # tutti i workspace con uno script di build
```

La modalità di sviluppo nel browser emula con localStorage i servizi di file e preferenze, quindi il front end si può sviluppare senza installare Rust.

Lo sviluppo nativo con Tauri richiede la toolchain stabile di Rust:

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Per configurare e impacchettare Android e iOS, installa la toolchain di ciascuna piattaforma secondo la documentazione ufficiale di Tauri 2. iOS va compilato su macOS con Xcode.

### Android

Installa Android Studio e, con l'SDK Manager, Android SDK Platform, Platform-Tools, Build-Tools, Command-line Tools e l'NDK (Side by side). Imposta `JAVA_HOME`, `ANDROID_HOME` e `NDK_HOME`, poi esegui:

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS (solo macOS)

Installa Xcode completo, CocoaPods e i target iOS di Rust, poi esegui:

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### Struttura del repository

Un monorepo con npm workspaces; i pacchetti condivisi sono usati come sorgenti TypeScript, senza fase di build.

| Percorso | Pacchetto | Contenuto |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | Parsing ChordPro, trasposizione, capotasto, voicing degli accordi, unione e sincronizzazione |
| `packages/viewer` | `@tabforge/viewer` | Visualizzatore di spartiti React, diagrammi degli accordi, barra degli strumenti, pannello degli accordi e `viewer.css` |
| `apps/app` | `@tabforge/app` | L'app React + Tauri (desktop, Android, iOS) |
| `apps/vscode` | `tabforge` | L'estensione per VS Code: supporto del linguaggio ChordPro e anteprima dal vivo |

---

## Come funziona

### Strategia dei dati

- Windows, macOS, Linux: l'utente sceglie una cartella degli spartiti e ogni brano è un file `.cho` indipendente.
- Android, iOS: la sandbox dell'app per impostazione predefinita, o una cartella collegata (iCloud Drive, fornitori dell'app File, alberi SAF). Collegando una cartella, l'app propone di copiarvi i brani della sandbox.
- SQLite non è la fonte autorevole degli spartiti; contiene solo indice, ricerca full-text, preferenze e dati di ripristino (le migrazioni coprono indice degli spartiti, FTS5, stato di lettura, diteggiature, bozze e stato di sincronizzazione).
- Su desktop le scritture sono quasi atomiche, con rilevamento dei conflitti tramite SHA-256.

### Cartella della libreria su mobile

Su mobile, `$APPDATA/songs` è la libreria predefinita. In alternativa l'utente può collegare una cartella (nell'interfaccia: «綁定歌本資料夾»), che conterrà la libreria come su desktop. L'accesso alle cartelle è gestito dal plugin locale `apps/app/src-tauri/plugins/library-folder`:

- iOS: qualsiasi cartella dell'app File — iCloud Drive o un fornitore come Google Drive che vi offre cartelle. Viene ricordata come security-scoped bookmark; prima di ogni scansione vengono richiesti i brani che iCloud non ha ancora scaricato.
- Android: un albero di Storage Access Framework (`content://`), mantenuto con un permesso persistente di lettura/scrittura. Le app di Google Drive e Dropbox non offrono alberi di cartelle ad altre app, quindi su Android scegli la memoria locale, una cartella di Syncthing o un fornitore che supporti `ACTION_OPEN_DOCUMENT_TREE`.

I file importati con il selettore di documenti di sistema vengono copiati nella libreria corrente; le esportazioni vengono scritte nella posizione scelta dall'utente nel selettore di sistema.

### Apri con

`.cho`, `.chordpro` e `.crd` sono registrati nel sistema operativo (`bundle.fileAssociations`, più `Info.ios.plist` e filtri intent Android aggiuntivi per i fornitori che segnalano testo semplice o `application/octet-stream`). Aprendone uno — doppio clic, «Apri con» o menu di condivisione — l'app chiede se copiarlo nella libreria o aprirlo sul posto. Se aperto sul posto, le modifiche vengono salvate nel file originale e non viene aggiunto alla libreria. Se la libreria contiene già un brano con lo stesso `{x-app-id}`, la finestra propone quel brano. Su Windows e Linux un secondo avvio passa i suoi file alla finestra già aperta (single instance).

### Sincronizzazione

Metti la cartella degli spartiti in una qualsiasi cartella sincronizzata del sistema per condividerla tra dispositivi, senza backend dedicato. Su desktop l'app osserva la cartella. Su mobile, dove non c'è un'osservazione affidabile dei file, riesegue la scansione della cartella collegata quando l'app torna in primo piano e ogni 30 secondi mentre è aperta. In entrambi i casi, ogni file modificato viene riconciliato con l'ultima versione letta dall'app (conservata in `file_sync_state.base_source`):

- Modificato altrove, nessuna modifica locale: viene ricaricato.
- Entrambe le parti hanno modificato righe diverse: unione a tre vie e salvataggio del risultato.
- Entrambe le parti hanno modificato le stesse righe: il file su disco resta com'è e le modifiche locali vengono salvate come `<titolo>（衝突副本 <data ora>）.cho`, contrassegnato con `{x-conflict-of: <id originale>}`.
- Eliminato altrove: viene rimosso, oppure ricreato se c'erano ancora modifiche locali non salvate.

Vengono rilevate anche le copie di conflitto create dagli strumenti di sincronizzazione stessi (stesso `{x-app-id}` dell'originale). Aprendo una copia di conflitto si può sostituire l'originale con essa o eliminarla.

---

## Licenza

TabForge 譜匠 ha una **doppia licenza**:

| Licenza | Per chi | Condizioni |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | Uso open source, personale, di valutazione e interno | Le opere derivate e le versioni modificate offerte tramite rete devono rilasciare il sorgente completo sotto AGPLv3 |
| Commerciale | Chi non può accettare gli obblighi della AGPL | Disponibile a pagamento, senza obbligo di pubblicare il sorgente |

Se la AGPLv3 non è adatta al tuo caso, è disponibile una licenza commerciale: vedi [LICENSING.md](LICENSING.md).

Copyright (C) 2026 Johnny Sung

Questo programma è software libero: puoi ridistribuirlo e/o modificarlo secondo i termini della versione 3 della GNU Affero General Public License pubblicata dalla Free Software Foundation. Questo programma è distribuito nella speranza che sia utile, ma SENZA ALCUNA GARANZIA; senza nemmeno la garanzia implicita di COMMERCIABILITÀ o IDONEITÀ PER UN PARTICOLARE SCOPO. Per i dettagli consulta la GNU Affero General Public License.
