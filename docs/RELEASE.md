# 發佈流程（GitHub Actions）

`.github/workflows/release.yml` 會在推送 `app-v*` tag 時，建置各平台安裝檔並上傳到一個 **draft release**：

| 平台 | 產物 | 簽章 |
|---|---|---|
| macOS（universal：Apple Silicon + Intel） | `.dmg` | 自簽憑證（不做公證） |
| Windows | `.msi`、`.exe`（NSIS） | 不簽 |
| Linux | `.deb`、`.rpm`、`.AppImage` | 不簽 |
| Android | universal `.apk`、`.aab` | 自有 keystore |

iOS 不在 CI 內建置。

簽章 secrets 都是選配：沒設定時該平台照樣建置，只是產物未簽章（Android 的 APK 檔名會帶 `-unsigned`）。

---

## 1. macOS 自簽憑證

### 為什麼要自簽

- **不簽**：每次更新 App，macOS 都把它當成不同的 App，鑰匙圈存取、檔案權限等授權要重新允許。
- **自簽**：簽章身分固定，跨版本的授權可以延續。
- **限制**：自簽憑證不受 Apple 信任，也無法公證（notarize）。使用者從網路下載後，第一次開啟仍會被 Gatekeeper 擋下（見下方「使用者第一次開啟」）。要完全消除這個提示，得改用付費 Apple Developer 帳號的 Developer ID 憑證並公證。

### 產生憑證（只需做一次）

用 macOS 內建的 `openssl` 即可，不需要 Apple 帳號。找一個**不在專案裡**的資料夾執行：

```sh
mkdir -p ~/tabforge-signing && cd ~/tabforge-signing

cat > codesign.cnf <<'EOF'
[req]
distinguished_name = dn
prompt = no
x509_extensions = ext
[dn]
CN = TabForge Self-Signed
[ext]
basicConstraints = critical,CA:false
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
EOF

# 10 年效期的自簽 code signing 憑證
/usr/bin/openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout key.pem -out cert.pem -days 3650 -config codesign.cnf

# 打包成 .p12，過程會要你設定一組密碼（之後填進 APPLE_CERTIFICATE_PASSWORD）
/usr/bin/openssl pkcs12 -export -inkey key.pem -in cert.pem \
  -name "TabForge Self-Signed" -out tabforge-codesign.p12
```

> 請用 `/usr/bin/openssl`（系統內建的 LibreSSL）。Homebrew 的 OpenSSL 3 預設產出的 `.p12` 加密格式，macOS 鑰匙圈可能讀不了；真的要用的話，`pkcs12 -export` 要加上 `-legacy`。

`CN`（這裡是 `TabForge Self-Signed`）就是簽章身分名稱。要改名的話，下面的 `APPLE_SIGNING_IDENTITY` 也要一起改。

**請妥善備份 `tabforge-codesign.p12` 和它的密碼**（例如存進密碼管理器）。換了憑證，等於換了簽章身分，使用者那邊的授權就得重新允許。`key.pem` 是私鑰，備份好 `.p12` 後就可以刪掉：

```sh
rm key.pem
```

### 設定 GitHub secrets

```sh
cd ~/tabforge-signing
base64 -i tabforge-codesign.p12 | gh secret set APPLE_CERTIFICATE --repo <你的帳號>/tabforge
gh secret set APPLE_CERTIFICATE_PASSWORD --repo <你的帳號>/tabforge   # 輸入剛剛設定的 .p12 密碼
gh secret set APPLE_SIGNING_IDENTITY --repo <你的帳號>/tabforge --body "TabForge Self-Signed"
```

也可以到 GitHub 網頁的 **Settings → Secrets and variables → Actions → New repository secret** 手動貼上。手動的話，`APPLE_CERTIFICATE` 的值用 `base64 -i tabforge-codesign.p12 | pbcopy` 複製。

### CI 裡做了什麼

macOS 的 codesign 不接受未受信任的憑證，所以 workflow 會先從 `.p12` 取出公開憑證，用 `sudo security add-trusted-cert` 把它設為 runner 上受信任的 code signing 憑證，再交給 Tauri 匯入並簽章。這只影響那台用完即丟的 runner，不會動到你自己的電腦。

### 檢查簽章

下載 release 裡的 `.dmg`，裝好後執行：

```sh
codesign -dv --verbose=2 "/Applications/TabForge 譜匠.app" 2>&1 | grep Authority
# 應顯示：Authority=TabForge Self-Signed
```

### 使用者第一次開啟

因為沒有公證，從網路下載的 App 第一次開啟會被擋下。以下擇一：

- 到 **系統設定 → 隱私權與安全性**，在下方找到 TabForge 譜匠，按「**強制打開**」。
- 或在終端機移除隔離標記：

  ```sh
  xattr -dr com.apple.quarantine "/Applications/TabForge 譜匠.app"
  ```

建議把這段放進 release notes，讓使用者看得到。

## 2. Android 簽章

### 產生 keystore（只需做一次）

需要 JDK 內附的 `keytool`：

```sh
cd ~/tabforge-signing
keytool -genkeypair -v -keystore tabforge-release.jks \
  -alias tabforge -keyalg RSA -keysize 2048 -validity 10000
```

過程會詢問密碼和名稱資訊。workflow 的 keystore 密碼和 key 密碼用的是同一組，如果 `keytool` 有另外問 key 密碼，請設成一樣的。

**務必備份 `tabforge-release.jks` 和密碼。** 遺失後就無法再發佈同一個 App 的更新：使用者得先解除安裝才能裝新版；如果已經上架 Google Play，就無法再更新同一個上架項目。

### 設定 GitHub secrets

```sh
base64 -i tabforge-release.jks | gh secret set ANDROID_KEYSTORE --repo <你的帳號>/tabforge
gh secret set ANDROID_KEYSTORE_PASSWORD --repo <你的帳號>/tabforge
gh secret set ANDROID_KEY_ALIAS --repo <你的帳號>/tabforge --body "tabforge"
```

### 本機簽章建置（選用）

在 `apps/app/src-tauri/gen/android/keystore.properties` 建立以下內容（這個檔案已被 gitignore）：

```properties
keyAlias=tabforge
password=<keystore 密碼>
storeFile=/Users/<你>/tabforge-signing/tabforge-release.jks
```

之後 `npm run tauri android build` 產出的 release APK 就會是簽章版；把這個檔案刪掉，就回到未簽章建置。

## 3. 發一個版本

1. 這三個檔案的版本號要同步改成新版本：
   - `apps/app/src-tauri/tauri.conf.json` 的 `version`（workflow 檢查的是這個）
   - `apps/app/src-tauri/Cargo.toml`
   - `apps/app/package.json`
2. Commit 後打 tag 並推送：

   ```sh
   git tag app-v0.2.0
   git push github main app-v0.2.0
   ```

   tag 必須是 `app-v` + `tauri.conf.json` 的版本，不一致時 workflow 會直接失敗。
3. 到 GitHub 的 **Actions** 分頁看進度，全部完成後到 **Releases** 找到 draft，確認檔案、補上 release notes，再按 **Publish release**。

如果某個平台失敗，修好後可以在 Actions 重新執行該 job，或用 **Run workflow** 手動輸入同一個 tag 重跑。workflow 會沿用既有的 draft release。Android 的檔案會直接覆蓋；桌面版（`tauri-action`）遇到同名檔案會以 `already_exists` 失敗，所以要重跑桌面版，請先在 draft 裡刪掉該平台的舊檔案。

注意：直接在 Actions 按 re-run，用的是 tag 當時那個 commit 的 workflow。如果修的是 workflow 本身，請改用 **Run workflow**、選 `main`，並輸入同一個 tag。

### Beta / pre-release 版本

版號可以帶 pre-release 後綴，例如 `0.2.0-beta.1`，tag 就是 `app-v0.2.0-beta.1`。tag 含有 `-` 時，workflow 建立的 draft 會自動標成 **pre-release**。

Windows MSI（WiX）的版號只能是數字（`major.minor.patch.build`），遇到 `beta` 會建置失敗。所以發 beta 時，要在 `tauri.conf.json` 的 `bundle.windows.wix.version` 填一個純數字版號，例如 `0.2.0.1`。之後發正式版時，記得把這個欄位拿掉，或改成對應的正式版號。

## VS Code 擴充套件

擴充套件由 `.github/workflows/release-vscode.yml` 另外發佈，與 App 的版本號各自獨立：

1. 修改 `apps/vscode/package.json` 的 `version`，並在 `apps/vscode/CHANGELOG.md` 補上這一版的說明。
2. Commit 後打 tag 並推送：

   ```sh
   git tag vscode-v0.2.0
   git push github main vscode-v0.2.0
   ```

   tag 必須是 `vscode-v` + `apps/vscode/package.json` 的版本，不一致時 workflow 會直接失敗。
3. workflow 會跑所有 workspace 的單元測試、打包 `.vsix`，並上傳到 draft release；確認後再按 **Publish release**。

上架 Visual Studio Marketplace 尚未自動化，需要時在本機以 `npx vsce publish` 發佈。

## 網站（GitHub Pages）

`.github/workflows/website.yml` 會在 `main` 上的 `apps/website/**`、`packages/**`、`docs/images/**` 有變動時，建置網站並部署到 <https://j796160836.github.io/tabforge/>。

- **一次性設定**：repo 的 Settings → Pages → Build and deployment → Source 選 **GitHub Actions**。
- **發版不用改網站**：下載按鈕在瀏覽器端讀 GitHub API 的最新 `app-v*`／`vscode-v*` release（含 pre-release，不含 draft），release 按下 **Publish** 後就會出現在網站上。

## Secrets 一覽

| Secret | 用途 |
|---|---|
| `APPLE_CERTIFICATE` | 自簽憑證 `.p12` 的 base64 |
| `APPLE_CERTIFICATE_PASSWORD` | `.p12` 密碼 |
| `APPLE_SIGNING_IDENTITY` | 憑證的 CN，例如 `TabForge Self-Signed` |
| `ANDROID_KEYSTORE` | `.jks` 的 base64 |
| `ANDROID_KEYSTORE_PASSWORD` | keystore（同時也是 key）密碼 |
| `ANDROID_KEY_ALIAS` | key alias，例如 `tabforge` |
