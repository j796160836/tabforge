<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="TabForge 图标" width="112" height="112" />
</p>

<h1 align="center">TabForge 谱匠</h1>

<p align="center">
  <strong>你的吉他歌本，是一份份属于你的纯文本文件。</strong><br />
  文件优先、完全离线的 ChordPro 编辑器与查看器，支持 Windows、macOS、Linux、Android 和 iOS。<br />
  无需账号、不依赖服务器、没有平台锁定。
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
  <strong>简体中文</strong> ·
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
  <img src="docs/images/play-light.png" alt="TabForge 弹奏界面：行内和弦、调性与变调夹信息，以及曲库侧栏" width="820" />
</p>

> 每首歌都是你所选文件夹中的一个独立 `.cho` 文件。TabForge 直接读写这些文件，SQLite 只用作索引。
> 把文件夹放进 iCloud Drive、Dropbox、OneDrive 或 Syncthing，歌本就会跟着你到每台设备。
>
> 界面提供 12 种语言，默认跟随系统语言，也可以在曲库侧栏切换。

---

## 功能

### 弹奏

- **移调与变调夹**：在 12 个半音间任意移调、设置变调夹（Capo），并可在和弦名称与级数（Nashville numbers）之间切换。斜线低音（slash bass）与升降记号会随调性调整。
- **调性建议**：每首歌顶部列出原调、男调／女调建议、拍号与速度。
- **和弦图**：点击任一和弦即可查看 EADGBE 指法与其他把位。
- **免手动阅读**：自动滚动、全屏，字号与显示模式按每首歌分别记住。
- **打印**：简洁的打印版面。

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="和弦抽屉：Em7 指法与其他把位" width="760" />
</p>

### 制谱

- **两种编辑器**：CodeMirror 原始 ChordPro 文本编辑器，搭配 Tiptap 可视化编辑器。
- **实时预览**：边输入边看谱面。
- **最近和弦**：一键插入刚用过的和弦。
- **曲谱信息面板**：无需改动指令即可编辑歌名、演唱者、调性、拍号、速度、变调夹与标签。
- **无损 ChordPro**：解析元数据、段落、注释与行内和弦，并保留未知指令。

<p align="center">
  <img src="docs/images/editor.png" alt="编辑界面：ChordPro 源码、实时预览与曲谱信息并排显示" width="760" />
</p>

### 曲库

- **搜索**：基于 SQLite FTS5，全文搜索歌名、歌手与歌词。
- **整理**：按标签筛选，按最近打开、最近修改或标题排序。
- **导入与导出**：导入 `.cho` 文件，也能导出到任意位置。
- **打开方式**：从文件管理器或分享菜单直接用 TabForge 打开 `.cho`、`.chordpro`、`.crd`。

### 同步

- **任意同步文件夹**：iCloud Drive、Dropbox、OneDrive、Syncthing，无需自建后端。
- **三方合并**：不同设备上的修改逐行合并。
- **冲突副本**：两边改到同一处时不会丢失任何内容，本地修改另存为副本，便于对比处理。

### 适配各种屏幕

- 桌面、平板、手机响应式布局。
- 浅色、深色与电子墨水屏主题。

<p align="center">
  <img src="docs/images/play-dark.png" alt="深色主题下的弹奏界面" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="手机曲库界面" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="深色主题下的手机编辑界面" width="280" /></td>
  </tr>
</table>

---

## 平台

| 平台 | 曲库位置 |
| --- | --- |
| Windows、macOS、Linux | 任选文件夹，每首歌是一个 `.cho` 文件 |
| iOS | 默认为应用沙盒，也可绑定“文件”App 中的任意文件夹（iCloud Drive、Google Drive 等） |
| Android | 默认为应用沙盒，也可绑定 Storage Access Framework 文件夹（本地存储、Syncthing 等） |
| VS Code | `tabforge` 扩展：ChordPro 语言支持与实时谱面预览 |

应用以 `app-v*` tag 发布，扩展以 `vscode-v*` tag 发布，详见 [`docs/RELEASE.md`](docs/RELEASE.md)。

---

## 从源码构建

需要 Node.js 22.12 或更高版本（项目在 [`.nvmrc`](.nvmrc) 中锁定 22.17.1，可运行 `nvm use` 切换）。

```bash
npm install
npm run dev     # 在浏览器中运行前端，无需 Rust
npm test
npm run build   # 构建所有带 build 脚本的 workspace
```

浏览器开发模式使用 localStorage 模拟文件与偏好服务，未安装 Rust 也能开发前端。

原生 Tauri 开发需要 Rust stable 工具链：

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Android／iOS 的初始化与打包，请按 Tauri 2 官方文档安装各平台工具链。iOS 必须在 macOS 上使用 Xcode 构建。

### Android

安装 Android Studio，并通过 SDK Manager 安装 Android SDK Platform、Platform-Tools、Build-Tools、Command-line Tools 与 NDK (Side by side)。设置 `JAVA_HOME`、`ANDROID_HOME`、`NDK_HOME` 后运行：

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS（仅限 macOS）

安装完整的 Xcode、CocoaPods 与 Rust iOS targets 后运行：

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### 项目结构

基于 npm workspaces 的 monorepo；共享包直接以 TypeScript 源码引用，无需单独构建。

| 路径 | 包 | 内容 |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | ChordPro 解析、移调、变调夹、和弦指法、合并与同步 |
| `packages/viewer` | `@tabforge/viewer` | React 谱面、和弦图、查看工具栏、和弦抽屉与 `viewer.css` |
| `apps/app` | `@tabforge/app` | React + Tauri 应用（桌面、Android、iOS） |
| `apps/vscode` | `tabforge` | VS Code 扩展：ChordPro 语言支持与实时谱面预览 |

---

## 工作原理

### 数据策略

- Windows、macOS、Linux：用户选择曲谱文件夹，每首歌是一个独立的 `.cho` 文件。
- Android、iOS：默认为应用沙盒，也可绑定文件夹（iCloud Drive、“文件”App 中的服务、SAF 文件夹树）。绑定时会询问是否把沙盒中的曲谱复制过去。
- SQLite 不是曲谱的唯一来源；它只保存索引、全文搜索、偏好与恢复数据（migrations 涵盖曲谱索引、FTS5、阅读状态、和弦指法、草稿与同步状态）。
- 桌面版采用近似原子写入，并以 SHA-256 检测冲突。

### 移动端曲库文件夹

移动端默认以 `$APPDATA/songs` 作为曲库，也可以“绑定歌本文件夹”（界面文字为「綁定歌本資料夾」），之后就和桌面版一样以该文件夹为曲库。文件夹访问由本地插件 `apps/app/src-tauri/plugins/library-folder` 负责：

- iOS：“文件”App 中的任意文件夹，包括 iCloud Drive，以及 Google Drive 等在“文件”中提供文件夹的服务。绑定后以 security-scoped bookmark 记住；每次扫描前，会先请求下载 iCloud 尚未下载的曲谱。
- Android：Storage Access Framework 文件夹树（`content://`），以可持久保存的读写权限记住。Google Drive、Dropbox App 不向其他应用提供文件夹树，因此在 Android 上请选择本地存储、Syncthing 文件夹，或支持 `ACTION_OPEN_DOCUMENT_TREE` 的服务。

通过系统文档选择器导入的文件会复制到当前曲库；导出则写回用户在系统选择器中指定的位置。

### 打开方式（Open with）

`.cho`、`.chordpro`、`.crd` 已向操作系统注册（`bundle.fileAssociations`，以及 `Info.ios.plist` 和 Android 额外的 intent filter，用于那些把类型报告为纯文本或 `application/octet-stream` 的服务）。通过双击、“打开方式”或分享菜单打开时，会询问要复制到曲库还是直接打开。直接打开时，修改会存回原文件，不会加入曲库。如果曲库中已有相同 `{x-app-id}` 的曲谱，对话框会改为提供曲库中的版本。在 Windows 与 Linux 上，如果应用已在运行，再次打开的文件会交给现有窗口（single instance）。

### 同步

把曲谱文件夹放进任意系统同步文件夹，就能在设备间共享，无需自建后端。桌面版会监视文件夹。移动端没有可靠的文件监视，所以绑定文件夹后，会在应用回到前台时以及运行期间每 30 秒重新扫描一次。两者都以上次读取的版本（保存在 `file_sync_state.base_source`）为基准处理每个变动的文件：

- 在别处修改、本地没有修改：直接重新加载。
- 两边改了不同的行：三方合并后保存。
- 两边改了相同的行：保留磁盘上的版本，本地修改另存为 `<歌名>（衝突副本 <日期 时间>）.cho`，并以 `{x-conflict-of: <原曲 id>}` 标记。
- 在别处删除：从曲库移除；如果本地还有未保存的修改，则重新创建文件。

同步工具自己生成的冲突副本（与原曲共用相同 `{x-app-id}`）也会被识别。打开冲突副本时，可选择用它替换原曲或将其删除。

---

## 许可

TabForge 谱匠采用**双重许可（dual licensing）**：

| 许可 | 适用对象 | 条件 |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | 开源、个人、评估与内部使用 | 衍生作品以及通过网络提供服务的修改版，均须以 AGPLv3 发布完整源码 |
| 商业许可 | 无法接受 AGPL 义务者 | 付费获取，无需公开源码 |

如果 AGPLv3 不适合你的使用场景，可以获取商业许可，详见 [LICENSING.md](LICENSING.md)。

Copyright (C) 2026 Johnny Sung

本程序是自由软件：你可以依据自由软件基金会发布的 GNU Affero 通用公共许可证第 3 版，重新分发和／或修改本程序。分发本程序是希望它有用，但不提供任何担保，也没有适销性或特定用途适用性的默示担保。详情请参阅 GNU Affero 通用公共许可证。
