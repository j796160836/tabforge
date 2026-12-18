<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="TabForge アイコン" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>あなたのギター歌本を、あなたが持つプレーンテキストのファイルで。</strong><br />
  ファイルファーストで完全オフラインの ChordPro エディター／ビューアー。Windows、macOS、Linux、Android、iOS に対応。<br />
  アカウント不要、サーバー不要、ロックインなし。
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
  <strong>日本語</strong> ·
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
  <img src="docs/images/play-light.png" alt="TabForge の演奏画面：インラインコード、キーとカポの情報、ライブラリのサイドバー" width="820" />
</p>

> 曲はすべて、あなたが選んだフォルダー内の独立した `.cho` ファイルです。TabForge はそのファイルを直接読み書きし、
> SQLite はインデックスとしてのみ使います。フォルダーを iCloud Drive、Dropbox、OneDrive、Syncthing に置けば、
> 歌本はどのデバイスにもついてきます。
>
> UI は 12 言語に対応し、既定ではシステムの言語に合わせます。ライブラリのサイドバーで切り替えることもできます。

---

## 機能

### 演奏

- **移調とカポ**：12 半音の範囲で移調し、カポを設定し、コード名とディグリー（Nashville numbers）を切り替えられます。分数コード（slash bass）や異名同音の表記もキーに合わせて調整されます。
- **推奨キー**：各曲の冒頭に原曲キー、男性／女性向けの推奨キー、拍子、テンポを表示します。
- **コードダイアグラム**：コードをタップすると EADGBE の押さえ方と別のボイシングを表示します。
- **ハンズフリーで読む**：自動スクロール、全画面表示。文字サイズと表示モードは曲ごとに記憶されます。
- **印刷**：紙用のすっきりした印刷レイアウト。

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="Em7 の押さえ方と別ボイシングを表示するコードドロワー" width="760" />
</p>

### 譜面作成

- **2 つのエディター**：ChordPro をそのまま編集する CodeMirror エディターと、Tiptap のビジュアルエディター。
- **ライブプレビュー**：入力に合わせて譜面が更新されます。
- **最近使ったコード**：直前に使ったコードをワンタップで挿入。
- **曲情報パネル**：ディレクティブに触れずに、タイトル、アーティスト、キー、拍子、テンポ、カポ、タグを編集できます。
- **ロスレスな ChordPro**：メタデータ、セクション、コメント、インラインコードを解析し、未知のディレクティブも保持します。

<p align="center">
  <img src="docs/images/editor.png" alt="ChordPro ソース、ライブプレビュー、曲情報を並べたエディター" width="760" />
</p>

### ライブラリ

- **検索**：タイトル、アーティスト、歌詞を全文検索（SQLite FTS5）。
- **整理**：タグで絞り込み、最近開いた順・最近更新した順・タイトル順に並べ替え。
- **インポートとエクスポート**：`.cho` ファイルを取り込み、好きな場所に書き出せます。
- **このアプリで開く**：ファイルマネージャーや共有シートから `.cho`、`.chordpro`、`.crd` を TabForge で開けます。

### 同期

- **どの同期フォルダーでも**：iCloud Drive、Dropbox、OneDrive、Syncthing。専用のバックエンドは不要です。
- **3-way マージ**：別のデバイスで行った編集を行単位でマージします。
- **競合コピー**：同じ行が両側で変更されても何も失われません。ローカルの編集は別のコピーとして保存され、比較して解決できます。

### あらゆる画面で

- デスクトップ、タブレット、スマートフォンに対応したレスポンシブレイアウト。
- ライト、ダーク、電子ペーパーの 3 テーマ。

<p align="center">
  <img src="docs/images/play-dark.png" alt="ダークテーマの演奏画面" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="スマートフォンのライブラリ画面" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="ダークテーマのスマートフォンのエディター" width="280" /></td>
  </tr>
</table>

---

## 対応プラットフォーム

| プラットフォーム | ライブラリの場所 |
| --- | --- |
| Windows、macOS、Linux | 任意のフォルダー。1 曲が 1 つの `.cho` ファイル |
| iOS | 既定はアプリのサンドボックス。「ファイル」App の任意のフォルダー（iCloud Drive、Google Drive など）も選択可 |
| Android | 既定はアプリのサンドボックス。Storage Access Framework のフォルダー（ローカルストレージ、Syncthing など）も選択可 |
| VS Code | `tabforge` 拡張機能：ChordPro の言語サポートと譜面のライブプレビュー |

アプリは `app-v*`、拡張機能は `vscode-v*` タグでリリースされます。詳しくは [`docs/RELEASE.md`](docs/RELEASE.md) を参照してください。

---

## ソースからのビルド

Node.js 22.12 以降が必要です。プロジェクトは [`.nvmrc`](.nvmrc) で 22.17.1 を指定しているので、`nvm use` で切り替えられます。

```bash
npm install
npm run dev     # ブラウザーでフロントエンドを起動（Rust 不要）
npm test
npm run build   # build スクリプトを持つすべての workspace
```

ブラウザーの開発モードでは localStorage でファイルと設定のサービスをエミュレートするため、Rust を入れなくてもフロントエンドを開発できます。

ネイティブの Tauri 開発には Rust の stable ツールチェーンが必要です。

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Android と iOS のセットアップやパッケージングは、Tauri 2 の公式ドキュメントに従って各プラットフォームのツールチェーンを用意してください。iOS は macOS と Xcode でビルドする必要があります。

### Android

Android Studio をインストールし、SDK Manager で Android SDK Platform、Platform-Tools、Build-Tools、Command-line Tools、NDK (Side by side) を入れます。`JAVA_HOME`、`ANDROID_HOME`、`NDK_HOME` を設定してから次を実行します。

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS（macOS のみ）

完全版の Xcode、CocoaPods、Rust の iOS ターゲットを入れてから次を実行します。

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### リポジトリ構成

npm workspaces のモノレポです。共有パッケージは TypeScript のソースのまま参照され、ビルド手順はありません。

| パス | パッケージ | 内容 |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | ChordPro の解析、移調、カポ、コードボイシング、マージと同期 |
| `packages/viewer` | `@tabforge/viewer` | React の譜面ビューアー、コードダイアグラム、ビューアーツールバー、コードドロワー、`viewer.css` |
| `apps/app` | `@tabforge/app` | React + Tauri アプリ（デスクトップ、Android、iOS） |
| `apps/vscode` | `tabforge` | VS Code 拡張機能：ChordPro の言語サポートと譜面のライブプレビュー |

---

## 仕組み

### データの扱い

- Windows、macOS、Linux：ユーザーが譜面フォルダーを選び、各曲は独立した `.cho` ファイルになります。
- Android、iOS：既定はアプリのサンドボックス。フォルダー（iCloud Drive、「ファイル」のプロバイダー、SAF ツリー）をバインドすることもできます。バインド時には、サンドボックス内の曲をそのフォルダーにコピーするか確認します。
- SQLite は譜面の正本ではなく、インデックス、全文検索、設定、復旧用データのみを保持します（マイグレーションは譜面インデックス、FTS5、閲覧状態、コードの押さえ方、下書き、同期状態を扱います）。
- デスクトップでの書き込みはほぼアトミックで、SHA-256 による競合検出を行います。

### モバイルのライブラリフォルダー

モバイルでは `$APPDATA/songs` が既定のライブラリです。代わりにフォルダーをバインドすると（UI 上の表記は「綁定歌本資料夾」）、デスクトップと同じくそのフォルダーがライブラリになります。フォルダーアクセスはローカルプラグイン `apps/app/src-tauri/plugins/library-folder` が担当します。

- iOS：「ファイル」App の任意のフォルダー。iCloud Drive のほか、Google Drive のように「ファイル」にフォルダーを提供するプロバイダーも使えます。security-scoped bookmark として記憶され、スキャンのたびに iCloud 上で未ダウンロードの曲を先に要求します。
- Android：Storage Access Framework のツリー（`content://`）を、永続的な読み書き権限とともに保持します。Google Drive と Dropbox のアプリは他のアプリにフォルダーツリーを提供しないため、Android ではローカルストレージ、Syncthing のフォルダー、または `ACTION_OPEN_DOCUMENT_TREE` に対応したプロバイダーを選んでください。

システムのドキュメントピッカーからインポートしたファイルは現在のライブラリにコピーされます。エクスポートは、システムのピッカーでユーザーが選んだ場所に書き出されます。

### このアプリで開く（Open with）

`.cho`、`.chordpro`、`.crd` は OS に登録されています（`bundle.fileAssociations`、`Info.ios.plist`、さらにプレーンテキストや `application/octet-stream` として報告するプロバイダー向けの Android intent filter）。ダブルクリック、「このアプリで開く」、共有シートで開くと、ライブラリにコピーするか、その場で開くかを尋ねます。その場で開いた場合、編集は元のファイルに保存され、ライブラリには追加されません。ライブラリに同じ `{x-app-id}` の曲がある場合は、代わりにその曲を開くよう提案します。Windows と Linux では、2 回目の起動はファイルを実行中のウィンドウに渡します（single instance）。

### 同期

譜面フォルダーを OS の同期フォルダーに置くだけでデバイス間で共有できます。専用のバックエンドはありません。デスクトップではフォルダーを監視します。確実なファイル監視ができないモバイルでは、アプリがフォアグラウンドに戻ったときと、起動中は 30 秒ごとに、バインドしたフォルダーを再スキャンします。いずれの場合も、変更された各ファイルは、アプリが最後に読み込んだ版（`file_sync_state.base_source` に保存）を基準に調整されます。

- 他所で変更され、ローカルの編集がない：再読み込みします。
- 両側で別々の行を編集：3-way マージして保存します。
- 両側で同じ行を編集：ディスク上のファイルはそのまま残し、ローカルの編集を `<タイトル>（衝突副本 <日時>）.cho` として保存し、`{x-conflict-of: <元の id>}` で印を付けます。
- 他所で削除：ライブラリから外します。未保存のローカル編集があればファイルを作り直します。

同期ツール自身が作った競合コピー（元と同じ `{x-app-id}`）も検出されます。競合コピーを開くと、それで元の曲を置き換えるか、削除するかを選べます。

---

## ライセンス

TabForge 譜匠は**デュアルライセンス**です。

| ライセンス | 対象 | 条件 |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | オープンソース、個人、評価、社内での利用 | 派生物や、ネットワーク越しに提供する改変版は、完全なソースを AGPLv3 で公開する必要があります |
| 商用ライセンス | AGPL の義務を受け入れられない方 | 有償で提供。ソースの公開義務はありません |

AGPLv3 が用途に合わない場合は商用ライセンスをご利用いただけます。[LICENSING.md](LICENSING.md) を参照してください。

Copyright (C) 2026 Johnny Sung

本プログラムはフリーソフトウェアです。フリーソフトウェア財団が公表した GNU Affero 一般公衆利用許諾書の第 3 版の条件の下で、再頒布および／または改変することができます。本プログラムは有用であることを願って頒布されますが、商品性や特定目的への適合性の黙示的な保証を含め、いかなる保証もありません。詳しくは GNU Affero 一般公衆利用許諾書を参照してください。
