# App icon sources

Each platform gets its own variant of the 譜匠 brand mark (`public/brand-mark.svg`):

| File | Used for |
| --- | --- |
| `app-icon-desktop.svg` | Windows `.ico`, Linux PNGs, Windows Store logos |
| `app-icon-macos.svg` | macOS `.icns` (Apple icon grid: 824 px rounded square on 1024 px, with shadow) |
| `app-icon-mobile.svg` | iOS and legacy Android launcher (full bleed, opaque; the OS masks the corners) |
| `android-background.svg`, `android-foreground.svg` | Android adaptive icon layers; the glyph is shrunk to stay inside circular masks |
| `mobile-manifest.json` | `tauri icon` manifest tying the mobile files together |

## Regenerating

Run from the repository root. Each variant goes to a scratch folder, then only its files are copied:

```bash
npx tauri icon src-tauri/icons/source/app-icon-desktop.svg -o /tmp/icons/desktop
npx tauri icon src-tauri/icons/source/app-icon-macos.svg -o /tmp/icons/macos
npx tauri icon src-tauri/icons/source/mobile-manifest.json -o /tmp/icons/mobile

cp /tmp/icons/desktop/*.png /tmp/icons/desktop/icon.ico src-tauri/icons/
cp /tmp/icons/macos/icon.icns src-tauri/icons/
cp -R /tmp/icons/mobile/android/. src-tauri/icons/android/
cp /tmp/icons/mobile/ios/*.png src-tauri/icons/ios/
cp /tmp/icons/mobile/ios/*.png src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset/
```

App Store Connect rejects app icons with an alpha channel, and `tauri icon` keeps one even when the
image is opaque. Flatten the iOS PNGs afterwards:

```bash
python3 -c "
import sys; from PIL import Image
for path in sys.argv[1:]: Image.open(path).convert('RGB').save(path)
" src-tauri/icons/ios/*.png src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset/*.png
```
