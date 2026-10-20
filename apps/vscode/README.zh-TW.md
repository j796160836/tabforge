# TabForge 譜匠 VS Code 擴充套件

在 VS Code 裡編輯純文字 ChordPro 吉他譜，並使用
TabForge 譜匠的即時譜面：移調、Capo 與降弦、
吉他／烏克麗麗和弦圖，以及輸入時的錯誤提示。

## 功能

- **ChordPro 語言支援**（`.cho`、`.chordpro`、`.chopro`、`.crd`）：語法上色、段落摺疊、
  程式碼片段（`song`、`verse`、`chorus`、`bridge`、`tab`、`comment`）與段落大綱。
- **即時譜面預覽**（`Ctrl/Cmd+K V`，或編輯器標題列的預覽按鈕）：
  - 調性選單：半音移調或直接選調，原調／男調／女調／上次彈奏快選，Capo 1–12 與降半音、降全音。
  - 顯示選單：和弦名稱、級數或只顯示歌詞；和弦圖可放在和弦下方、右側或下方，吉他或烏克麗麗；
    歌詞、和弦、和弦圖大小。
  - 自動捲動與全螢幕彈奏。
  - 點和弦查看按法與其他把位。
  - 預覽會跟著編輯器游標捲動；在預覽中雙擊一行即可跳到原始碼。
  - 每首歌的顯示設定都會記住（依 `{x-app-id}`，沒有時依檔案）。
  - 預設跟隨 VS Code 色彩主題，也可改用譜匠的紙張、深色或電子紙主題。
- **滑鼠移到和弦上**即可看到最多三種按法圖。
- **自動完成**：`[` 後補和弦（本曲已用的優先），`{` 後補指令。
- **錯誤提示**：無法辨識的和弦與指令；`{capo}` 與 `{x-tune-down}` 不一致時提供快速修正。
- **指令**：「TabForge: Transpose Up / Down a Semitone」與「Transpose to Key…」會改寫選取範圍
  的和弦，沒有選取時改寫整首並更新 `{key}`；「TabForge: New Song」以範本開新曲譜。

## 設定

| 設定 | 預設 | 說明 |
| --- | --- | --- |
| `tabforge.preview.theme` | `auto` | `auto` 跟隨 VS Code；或 `light`、`dark`、`eink`。 |
| `tabforge.preview.instrument` | `guitar` | 滑鼠提示和弦圖與尚未預覽過的歌曲所用的樂器。 |
| `tabforge.preview.scrollSync` | `true` | 預覽跟著游標所在行捲動。 |

## 開發

擴充套件位於譜匠 monorepo 的 `apps/vscode`，與 App 共用 ChordPro 領域邏輯（`@tabforge/core`）
與譜面檢視元件（`@tabforge/viewer`）。以下指令在 repo 根目錄執行（需要 Node.js 22.12 以上，
`nvm use` 會讀取 `.nvmrc`）：

```bash
npm install
npm run build -w tabforge             # 打包 dist/extension.js 與 dist/webview.{js,css}
npm test                              # 所有 workspace 的單元測試，含共用套件
npm run test:integration -w tabforge  # 在 VS Code 中以 samples/ 執行擴充套件
npm run package -w tabforge           # 產生 apps/vscode/tabforge-<version>.vsix
```

在「執行與偵錯」選 **Run VS Code Extension**（或按 `F5`），會開啟載入 `samples/` 資料夾的擴充套件開發視窗。

## 授權

AGPL-3.0-only，另提供商業授權。詳見 `LICENSE` 與 `LICENSING.md`。
