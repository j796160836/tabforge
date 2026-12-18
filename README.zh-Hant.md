<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="TabForge 圖示" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>你的吉他歌本，是一份份屬於你的純文字檔。</strong><br />
  檔案優先、完全離線的 ChordPro 編輯器與瀏覽器，支援 Windows、macOS、Linux、Android 與 iOS。<br />
  不用帳號、不靠伺服器、沒有綁定。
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
  <strong>繁體中文</strong> ·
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
  <img src="docs/images/play-light.png" alt="TabForge 彈奏畫面：行內和弦、調性與 Capo 資訊，以及曲庫側欄" width="820" />
</p>

> 每首歌都是你選定資料夾裡的一個獨立 `.cho` 檔。TabForge 直接讀寫這些檔案，SQLite 只當索引。
> 把資料夾放進 iCloud Drive、Dropbox、OneDrive 或 Syncthing，歌本就跟著你到每台裝置。
>
> 介面提供 12 種語言，預設跟隨系統語言，也可以在曲庫側欄切換。

---

## 功能

### 彈奏

- **移調與 Capo**：12 個半音任意移調、設定 Capo，並可在和弦名稱與級數（Nashville numbers）間切換。Slash bass 與升降記號會依調性調整。
- **調性建議**：每首歌頂端列出原調、男調／女調建議、拍號與速度。
- **和弦圖**：點任一和弦即可查看 EADGBE 按法與其他把位。
- **免手動閱讀**：自動捲動、全螢幕，字級與顯示模式依每首歌分別記住。
- **列印**：乾淨的列印版面。

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="和弦抽屜：Em7 按法與其他把位" width="760" />
</p>

### 製譜

- **兩種編輯器**：CodeMirror 原始 ChordPro 文字編輯器，搭配 Tiptap 視覺編輯器。
- **即時預覽**：邊打邊看譜面。
- **最近和弦**：一鍵插入剛用過的和弦。
- **曲譜資料面板**：不碰指令就能編輯曲名、演唱者、調性、拍號、速度、Capo 與標籤。
- **無損 ChordPro**：解析中繼資料、段落、註解與行內和弦，並保留未知指令。

<p align="center">
  <img src="docs/images/editor.png" alt="編輯畫面：ChordPro 原始碼、即時預覽與曲譜資料並列" width="760" />
</p>

### 曲庫

- **搜尋**：以 SQLite FTS5 全文搜尋曲名、歌手與歌詞。
- **整理**：標籤篩選，依最近開啟、最近修改或標題排序。
- **匯入與匯出**：匯入 `.cho` 檔，也能匯出到任何位置。
- **開啟方式**：從檔案管理員或分享選單直接以 TabForge 開啟 `.cho`、`.chordpro`、`.crd`。

### 同步

- **任何同步資料夾**：iCloud Drive、Dropbox、OneDrive、Syncthing，不需自建後端。
- **三向合併**：不同裝置上的修改逐行合併。
- **衝突副本**：兩邊改到同一段時不會遺失任何內容，本機修改另存為副本，方便比對處理。

### 各種螢幕

- 桌面、平板、手機響應式版面。
- 淺色、深色與電子紙主題。

<p align="center">
  <img src="docs/images/play-dark.png" alt="深色主題的彈奏畫面" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="手機曲庫畫面" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="深色主題的手機編輯畫面" width="280" /></td>
  </tr>
</table>

---

## 平台

| 平台 | 曲庫位置 |
| --- | --- |
| Windows、macOS、Linux | 任選資料夾，每首歌是一個 `.cho` 檔 |
| iOS | 預設為 App 沙盒，也可綁定「檔案」App 中的任何資料夾（iCloud Drive、Google Drive……） |
| Android | 預設為 App 沙盒，也可綁定 Storage Access Framework 資料夾（本機儲存空間、Syncthing……） |
| VS Code | `tabforge` 擴充套件：ChordPro 語言支援與即時譜面預覽 |

App 以 `app-v*` tag 發佈，擴充套件以 `vscode-v*` tag 發佈，詳見 [`docs/RELEASE.md`](docs/RELEASE.md)。

---

## 從原始碼建置

需要 Node.js 22.12 以上（本專案以 [`.nvmrc`](.nvmrc) 鎖定 22.17.1，可執行 `nvm use` 切換）。

```bash
npm install
npm run dev     # 在瀏覽器中執行前端，不需要 Rust
npm test
npm run build   # 建置所有有 build script 的 workspace
```

瀏覽器開發模式使用 localStorage 模擬檔案與偏好服務，未安裝 Rust 也能開發前端。

原生 Tauri 開發需要 Rust stable toolchain：

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Android／iOS 初始化與打包請依 Tauri 2 官方文件安裝各平台工具鏈。iOS 必須在 macOS 與 Xcode 上建置。

### Android

安裝 Android Studio，並透過 SDK Manager 安裝 Android SDK Platform、Platform-Tools、Build-Tools、Command-line Tools 與 NDK (Side by side)。設定 `JAVA_HOME`、`ANDROID_HOME`、`NDK_HOME` 後執行：

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS（僅 macOS）

安裝完整 Xcode、CocoaPods 與 Rust iOS targets 後執行：

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### 專案結構

採用 npm workspaces 的 monorepo；共用套件直接以 TypeScript 原始碼引用，不需另外建置。

| 路徑 | 套件 | 內容 |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | ChordPro 解析、移調、Capo、和弦按法、合併與同步 |
| `packages/viewer` | `@tabforge/viewer` | React 譜面、和弦圖、檢視工具列、和弦按法抽屜與 `viewer.css` |
| `apps/app` | `@tabforge/app` | React + Tauri App（桌面、Android、iOS） |
| `apps/vscode` | `tabforge` | VS Code 擴充套件：ChordPro 語言支援與即時譜面預覽 |

---

## 運作方式

### 資料策略

- Windows、macOS、Linux：使用者選擇曲譜資料夾，每首歌曲為獨立 `.cho` 檔。
- Android、iOS：預設為 App 沙盒，也可以綁定資料夾（iCloud Drive、「檔案」裡的服務、SAF 資料夾樹）。綁定時會詢問是否把沙盒裡的曲譜複製過去。
- SQLite 不是曲譜唯一來源；它只保存索引、全文搜尋、偏好及復原資料（migrations 涵蓋曲譜索引、FTS5、閱讀狀態、和弦按法、草稿與同步狀態）。
- 桌面版以近似原子寫入存檔，並以 SHA-256 檢查衝突。

### 行動版曲庫資料夾

行動版預設以 `$APPDATA/songs` 作為曲庫，也可以「綁定歌本資料夾」，之後就跟桌面版一樣以該資料夾為曲庫。資料夾存取由本地外掛 `apps/app/src-tauri/plugins/library-folder` 負責：

- iOS：「檔案」App 裡的任何資料夾，包括 iCloud Drive，以及 Google Drive 等有在「檔案」裡提供資料夾的服務。綁定後以 security-scoped bookmark 記住；每次掃描前，會先要求下載 iCloud 尚未下載的曲譜。
- Android：Storage Access Framework 的資料夾樹（`content://`），以可持久保存的讀寫權限記住。Google Drive、Dropbox App 不提供資料夾樹給其他 App，因此 Android 上請選本機儲存空間、Syncthing 資料夾，或支援 `ACTION_OPEN_DOCUMENT_TREE` 的服務。

系統文件選擇器匯入的檔案會複製進目前的曲庫；匯出則寫回使用者在系統選擇器指定的位置。

### 開啟方式（Open with）

`.cho`、`.chordpro`、`.crd` 已向作業系統註冊。設定來自 `bundle.fileAssociations`、`Info.ios.plist`，以及 Android 額外的 intent filter（因為有些服務回報的類型是純文字或 `application/octet-stream`）。用雙擊、「開啟方式」或分享選單開啟時，會詢問要「複製到歌本庫」還是「僅開啟」。「僅開啟」時修改會直接存回原檔，不會加入歌本庫。如果歌本庫裡已有相同 `{x-app-id}` 的曲譜，會改為提供開啟歌本庫中的版本。Windows／Linux 上若 App 已在執行，再次開啟的檔案會交給既有視窗（single instance）。

### 同步

把曲譜資料夾放進任何作業系統同步資料夾，就能在裝置間共用，不需要自建後端。桌面版會監看資料夾。行動版沒有可靠的檔案監看，所以綁定資料夾後，會在 App 回到前景時，以及開著時每 30 秒重新掃描一次。兩者都以上次讀到的版本（存於 `file_sync_state.base_source`）為基準處理每個變動的檔案：

- 其他地方改了、本機沒有修改：直接重新載入。
- 兩邊改到不同行：三向合併後存檔。
- 兩邊改到同一段：檔案保留磁碟上的版本，本機的修改另存為 `<曲名>（衝突副本 <日期 時間>）.cho`，並以 `{x-conflict-of: <原曲 id>}` 標記。
- 其他地方刪除：從曲庫移除；若本機還有未儲存的修改，則重新建立檔案。

同步工具自己產生的衝突副本（與原曲共用相同 `{x-app-id}`）也會被辨識。開啟衝突副本時，可選擇以它取代原曲或刪除。

---

## 授權

TabForge 譜匠 採用**雙重授權（dual licensing）**：

| 授權 | 適用對象 | 條件 |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | 開源、個人、評估、內部使用 | 衍生作品與經網路提供服務的修改版，皆須以 AGPLv3 釋出完整原始碼 |
| 商業授權 | 不願受 AGPL 開源義務約束者 | 另行付費取得，不需公開原始碼 |

若 AGPLv3 的條款不適合您的使用情境，請洽詢商業授權，詳見 [LICENSING.md](LICENSING.md)。

Copyright (C) 2026 Johnny Sung

本程式為自由軟體：您可依據自由軟體基金會發布的 GNU Affero 通用公共授權條款第三版再次散布與／或修改本程式。本程式散布的目的是希望它有用，但不提供任何擔保；亦無對適售性或特定用途適用性的默示擔保。詳情請參閱 GNU Affero 通用公共授權條款。
