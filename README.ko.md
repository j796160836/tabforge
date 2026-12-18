<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="TabForge 아이콘" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>내 기타 송북을, 내가 소유한 일반 텍스트 파일로.</strong><br />
  파일 중심의 완전 오프라인 ChordPro 편집기이자 뷰어입니다. Windows, macOS, Linux, Android, iOS를 지원합니다.<br />
  계정도, 서버도, 종속도 없습니다.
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
  <strong>한국어</strong> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.pt-BR.md">Português (Brasil)</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <img src="docs/images/play-light.png" alt="TabForge 연주 화면: 인라인 코드, 키와 카포 정보, 라이브러리 사이드바" width="820" />
</p>

> 모든 곡은 사용자가 고른 폴더 안의 독립된 `.cho` 파일입니다. TabForge는 이 파일을 직접 읽고 쓰며,
> SQLite는 인덱스로만 사용합니다. 폴더를 iCloud Drive, Dropbox, OneDrive, Syncthing에 두면
> 송북이 모든 기기로 따라옵니다.
>
> 인터페이스는 12개 언어를 지원하며 기본적으로 시스템 언어를 따릅니다. 라이브러리 사이드바에서 바꿀 수도 있습니다.

---

## 기능

### 연주

- **조옮김과 카포**: 12반음 범위에서 조옮김하고, 카포를 설정하고, 코드 이름과 도수 표기(Nashville numbers)를 전환합니다. 분수 코드(slash bass)와 이명동음 표기도 키에 맞춰 바뀝니다.
- **추천 키**: 곡마다 원래 키, 남성/여성 추천 키, 박자, 템포를 맨 위에 보여 줍니다.
- **코드 다이어그램**: 코드를 탭하면 EADGBE 운지와 다른 보이싱을 볼 수 있습니다.
- **손 안 대고 읽기**: 자동 스크롤, 전체 화면, 그리고 곡마다 기억되는 글자 크기와 표시 모드.
- **인쇄**: 종이용 깔끔한 인쇄 레이아웃.

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="Em7 운지와 다른 보이싱을 보여 주는 코드 서랍" width="760" />
</p>

### 악보 작성

- **두 가지 편집기**: ChordPro 원문을 편집하는 CodeMirror 편집기와 Tiptap 비주얼 편집기.
- **실시간 미리 보기**: 입력하는 대로 악보가 갱신됩니다.
- **최근 코드**: 방금 쓴 코드를 한 번에 삽입합니다.
- **곡 정보 패널**: 지시어를 직접 건드리지 않고 제목, 아티스트, 키, 박자, 템포, 카포, 태그를 편집합니다.
- **손실 없는 ChordPro**: 메타데이터, 섹션, 주석, 인라인 코드를 파싱하고, 알 수 없는 지시어도 보존합니다.

<p align="center">
  <img src="docs/images/editor.png" alt="ChordPro 원문, 실시간 미리 보기, 곡 정보를 나란히 보여 주는 편집기" width="760" />
</p>

### 라이브러리

- **검색**: 제목, 아티스트, 가사 전문 검색(SQLite FTS5).
- **정리**: 태그 필터, 최근 연 순·최근 수정 순·제목 순 정렬.
- **가져오기와 내보내기**: `.cho` 파일을 가져오고 원하는 곳으로 내보냅니다.
- **연결 프로그램**: 파일 관리자나 공유 시트에서 `.cho`, `.chordpro`, `.crd`를 TabForge로 엽니다.

### 동기화

- **어떤 동기화 폴더든**: iCloud Drive, Dropbox, OneDrive, Syncthing. 별도 백엔드가 필요 없습니다.
- **3-way 병합**: 다른 기기에서 한 편집을 줄 단위로 병합합니다.
- **충돌 사본**: 양쪽에서 같은 줄을 고쳐도 아무것도 잃지 않습니다. 로컬 편집은 별도 사본으로 저장되어 비교하고 정리할 수 있습니다.

### 모든 화면에서

- 데스크톱, 태블릿, 휴대폰에 맞춘 반응형 레이아웃.
- 라이트, 다크, 전자잉크 테마.

<p align="center">
  <img src="docs/images/play-dark.png" alt="다크 테마의 연주 화면" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="휴대폰 라이브러리 화면" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="다크 테마의 휴대폰 편집기" width="280" /></td>
  </tr>
</table>

---

## 플랫폼

| 플랫폼 | 라이브러리 위치 |
| --- | --- |
| Windows, macOS, Linux | 원하는 폴더. 곡마다 `.cho` 파일 하나 |
| iOS | 기본은 앱 샌드박스. '파일' 앱의 어떤 폴더(iCloud Drive, Google Drive 등)든 지정 가능 |
| Android | 기본은 앱 샌드박스. Storage Access Framework 폴더(로컬 저장소, Syncthing 등) 지정 가능 |
| VS Code | `tabforge` 확장: ChordPro 언어 지원과 실시간 악보 미리 보기 |

앱은 `app-v*` 태그로, 확장은 `vscode-v*` 태그로 릴리스됩니다. 자세한 내용은 [`docs/RELEASE.md`](docs/RELEASE.md)를 참고하세요.

---

## 소스에서 빌드하기

Node.js 22.12 이상이 필요합니다. 프로젝트는 [`.nvmrc`](.nvmrc)에 22.17.1을 고정해 두었으니 `nvm use`로 전환하세요.

```bash
npm install
npm run dev     # 브라우저에서 프런트엔드 실행, Rust 불필요
npm test
npm run build   # build 스크립트가 있는 모든 workspace
```

브라우저 개발 모드는 localStorage로 파일과 환경설정 서비스를 흉내 내므로, Rust 없이도 프런트엔드를 개발할 수 있습니다.

네이티브 Tauri 개발에는 Rust stable 툴체인이 필요합니다.

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Android와 iOS 설정 및 패키징은 Tauri 2 공식 문서에 따라 각 플랫폼의 툴체인을 설치하세요. iOS는 macOS의 Xcode로 빌드해야 합니다.

### Android

Android Studio를 설치한 뒤 SDK Manager에서 Android SDK Platform, Platform-Tools, Build-Tools, Command-line Tools, NDK (Side by side)를 설치합니다. `JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME`을 설정하고 다음을 실행합니다.

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS (macOS 전용)

전체 Xcode, CocoaPods, Rust iOS 타깃을 설치한 뒤 다음을 실행합니다.

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### 저장소 구조

npm workspaces 모노레포입니다. 공유 패키지는 TypeScript 소스 그대로 사용하며 별도 빌드 단계가 없습니다.

| 경로 | 패키지 | 내용 |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | ChordPro 파싱, 조옮김, 카포, 코드 보이싱, 병합과 동기화 |
| `packages/viewer` | `@tabforge/viewer` | React 악보 뷰어, 코드 다이어그램, 뷰어 툴바, 코드 서랍, `viewer.css` |
| `apps/app` | `@tabforge/app` | React + Tauri 앱(데스크톱, Android, iOS) |
| `apps/vscode` | `tabforge` | VS Code 확장: ChordPro 언어 지원과 실시간 악보 미리 보기 |

---

## 동작 방식

### 데이터 전략

- Windows, macOS, Linux: 사용자가 악보 폴더를 고르고, 곡마다 독립된 `.cho` 파일이 됩니다.
- Android, iOS: 기본은 앱 샌드박스이며, 폴더(iCloud Drive, '파일' 제공자, SAF 트리)를 연결할 수도 있습니다. 폴더를 연결할 때 샌드박스의 곡을 복사할지 묻습니다.
- SQLite는 악보의 원본이 아니며, 인덱스, 전문 검색, 환경설정, 복구 데이터만 담습니다(마이그레이션은 악보 인덱스, FTS5, 읽기 상태, 코드 운지, 초안, 동기화 상태를 다룹니다).
- 데스크톱 쓰기는 거의 원자적이며 SHA-256으로 충돌을 감지합니다.

### 모바일 라이브러리 폴더

모바일에서는 `$APPDATA/songs`가 기본 라이브러리입니다. 대신 폴더를 연결하면(UI 표기: "綁定歌本資料夾") 데스크톱처럼 그 폴더가 라이브러리가 됩니다. 폴더 접근은 로컬 플러그인 `apps/app/src-tauri/plugins/library-folder`가 담당합니다.

- iOS: '파일' 앱의 어떤 폴더든 가능합니다. iCloud Drive, 그리고 Google Drive처럼 '파일'에 폴더를 제공하는 서비스도 됩니다. security-scoped bookmark로 기억하며, 스캔할 때마다 iCloud에서 아직 내려받지 않은 곡을 먼저 요청합니다.
- Android: Storage Access Framework 트리(`content://`)를 영구 읽기/쓰기 권한과 함께 유지합니다. Google Drive와 Dropbox 앱은 다른 앱에 폴더 트리를 제공하지 않으므로, Android에서는 로컬 저장소, Syncthing 폴더, 또는 `ACTION_OPEN_DOCUMENT_TREE`를 지원하는 제공자를 고르세요.

시스템 문서 선택기로 가져온 파일은 현재 라이브러리로 복사되고, 내보내기는 사용자가 시스템 선택기에서 고른 위치에 기록됩니다.

### 연결 프로그램(Open with)

`.cho`, `.chordpro`, `.crd`는 OS에 등록됩니다(`bundle.fileAssociations`, `Info.ios.plist`, 그리고 일반 텍스트나 `application/octet-stream`으로 보고하는 제공자를 위한 Android intent filter). 더블 클릭, '연결 프로그램', 공유 시트로 열면 라이브러리로 복사할지, 그 자리에서 열지 묻습니다. 그 자리에서 열면 편집 내용이 원본 파일에 저장되고 라이브러리에는 추가되지 않습니다. 라이브러리에 같은 `{x-app-id}`의 곡이 있으면 대신 그 곡을 제안합니다. Windows와 Linux에서는 두 번째 실행이 파일을 실행 중인 창에 넘깁니다(single instance).

### 동기화

악보 폴더를 OS 동기화 폴더에 넣기만 하면 기기 간에 공유됩니다. 별도 백엔드는 없습니다. 데스크톱에서는 폴더를 감시합니다. 신뢰할 만한 파일 감시가 없는 모바일에서는 앱이 포그라운드로 돌아올 때와 실행 중 30초마다 연결된 폴더를 다시 스캔합니다. 어느 쪽이든 변경된 파일은 앱이 마지막으로 읽은 버전(`file_sync_state.base_source`에 저장)을 기준으로 맞춥니다.

- 다른 곳에서 변경되고 로컬 편집이 없음: 다시 불러옵니다.
- 양쪽이 서로 다른 줄을 편집: 3-way 병합 후 저장합니다.
- 양쪽이 같은 줄을 편집: 디스크의 파일은 그대로 두고, 로컬 편집을 `<제목>（衝突副本 <날짜 시간>）.cho`로 저장하며 `{x-conflict-of: <원본 id>}`로 표시합니다.
- 다른 곳에서 삭제됨: 라이브러리에서 제거하고, 저장되지 않은 로컬 편집이 있으면 파일을 다시 만듭니다.

동기화 도구가 직접 만든 충돌 사본(원본과 같은 `{x-app-id}`)도 감지합니다. 충돌 사본을 열면 그것으로 원본을 대체하거나 삭제할 수 있습니다.

---

## 라이선스

TabForge 譜匠은 **이중 라이선스**입니다.

| 라이선스 | 대상 | 조건 |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | 오픈 소스, 개인, 평가, 내부 사용 | 파생 저작물과 네트워크로 제공하는 수정본은 전체 소스를 AGPLv3로 공개해야 합니다 |
| 상용 라이선스 | AGPL 의무를 받아들일 수 없는 경우 | 유료로 제공되며 소스 공개 의무가 없습니다 |

AGPLv3가 용도에 맞지 않으면 상용 라이선스를 이용할 수 있습니다. [LICENSING.md](LICENSING.md)를 참고하세요.

Copyright (C) 2026 Johnny Sung

이 프로그램은 자유 소프트웨어입니다. 자유 소프트웨어 재단이 공표한 GNU Affero 일반 공중 사용 허가서 제3판의 조건에 따라 재배포하거나 수정할 수 있습니다. 이 프로그램은 유용하게 쓰이기를 바라며 배포되지만, 상품성이나 특정 목적 적합성에 대한 묵시적 보증을 포함하여 어떠한 보증도 제공하지 않습니다. 자세한 내용은 GNU Affero 일반 공중 사용 허가서를 참고하세요.
