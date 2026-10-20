# TabForge 譜匠

**繁體中文** · [English](README.md)

一個以 ChordPro 純文字為核心、檔案優先、完全離線的吉他譜編輯器與瀏覽器。前端使用 React 19，原生外殼使用 Tauri 2，個人索引與偏好存於 SQLite。

## 已實作

- ChordPro 中繼資料、段落、註解、行內和弦與未知指令保留
- 和弦解析、12 音移調、slash bass、升降記號與級數顯示
- CodeMirror 原始文字編輯器與 Tiptap 視覺編輯器
- 即時預覽、最近使用和弦、內建 EADGBE 和弦圖
- 曲庫搜尋、標籤篩選、排序、匯入、匯出與列印版面
- 每首歌的移調、Capo、字級、顯示模式與自動捲動偏好
- Tauri 桌面資料夾掃描、SHA-256 衝突檢查與近似原子寫入
- 透過任何作業系統同步資料夾（iCloud Drive、Dropbox、OneDrive、Syncthing）跨裝置同步：檔案監看、三向合併與衝突副本
- SQLite migrations：曲譜索引、FTS5、閱讀狀態、和弦按法、草稿與同步狀態
- 桌面、平板、手機響應式版面與深色模式
- 瀏覽器 fallback，可在未安裝 Rust 時進行前端開發

## 專案結構

採用 npm workspaces 的 monorepo；共用套件直接以 TypeScript 原始碼引用，不需另外建置。

| 路徑 | 套件 | 內容 |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | ChordPro 解析、移調、Capo、和弦按法、合併與同步 |
| `packages/viewer` | `@tabforge/viewer` | React 譜面、和弦圖、檢視工具列、和弦按法抽屜與 `viewer.css` |
| `apps/app` | `@tabforge/app` | React + Tauri App（桌面、Android、iOS） |
| `apps/vscode` | `tabforge` | VS Code 擴充套件：ChordPro 語言支援與即時譜面預覽 |

App 以 `app-v*` tag 發佈，擴充套件以 `vscode-v*` tag 發佈，詳見 `docs/RELEASE.md`。

## 開發

需要 Node.js 22.12 以上（本專案以 [`.nvmrc`](.nvmrc) 鎖定 22.17.1，可執行 `nvm use` 切換）。

```bash
npm install
npm run dev
npm test
npm run build
```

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

行動版以 `$APPDATA/songs` 作為主曲庫。系統文件選擇器匯入的 `content://`（Android）或 `file://`（iOS）檔案會複製進沙盒；匯出則寫回使用者在系統選擇器指定的位置。

## 資料策略

- Windows、macOS、Linux：使用者選擇曲譜資料夾，每首歌曲為獨立 `.cho` 檔。
- Android、iOS：以 App 沙盒為主，透過文件選擇器匯入、匯出。
- SQLite 不是曲譜唯一來源；它只保存索引、全文搜尋、偏好及復原資料。
- 瀏覽器開發模式使用 localStorage 模擬檔案與偏好服務。

## 同步

把曲譜資料夾放進任何作業系統同步資料夾，就能在裝置間共用，不需要自建後端。桌面版會監看資料夾，並以上次讀到的版本（存於 `file_sync_state.base_source`）為基準處理每個變動的檔案：

- 其他地方改了、本機沒有修改：直接重新載入。
- 兩邊改到不同行：三向合併後存檔。
- 兩邊改到同一段：檔案保留磁碟上的版本，本機的修改另存為 `<曲名>（衝突副本 <日期 時間>）.cho`，並以 `{x-conflict-of: <原曲 id>}` 標記。
- 其他地方刪除：從曲庫移除；若本機還有未儲存的修改，則重新建立檔案。

同步工具自己產生的衝突副本（與原曲共用相同 `{x-app-id}`）也會被辨識。開啟衝突副本時，可選擇以它取代原曲或刪除。

## 授權

TabForge 譜匠 採用**雙重授權（dual licensing）**：

| 授權 | 適用對象 | 條件 |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | 開源、個人、評估、內部使用 | 衍生作品與經網路提供服務的修改版，皆須以 AGPLv3 釋出完整原始碼 |
| 商業授權 | 不願受 AGPL 開源義務約束者 | 另行付費取得，不需公開原始碼 |

若 AGPLv3 的條款不適合您的使用情境，請洽詢商業授權，詳見 [LICENSING.md](LICENSING.md)。

Copyright (C) 2026 Johnny Sung

本程式為自由軟體：您可依據自由軟體基金會發布的 GNU Affero 通用公共授權條款第三版再次散布與／或修改本程式。本程式散布的目的是希望它有用，但不提供任何擔保；亦無對適售性或特定用途適用性的默示擔保。詳情請參閱 GNU Affero 通用公共授權條款。
