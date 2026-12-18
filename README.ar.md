<div dir="rtl">

<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="أيقونة TabForge" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>كتاب أغانيك للغيتار، في ملفات نصية بسيطة تملكها أنت.</strong><br />
  محرر وعارض ChordPro يعتمد على الملفات ويعمل دون اتصال بالكامل، لأنظمة Windows وmacOS وLinux وAndroid وiOS.<br />
  بلا حساب، بلا خادم، بلا احتجاز.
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
  <a href="README.it.md">Italiano</a> ·
  <a href="README.pt-BR.md">Português (Brasil)</a> ·
  <a href="README.ru.md">Русский</a> ·
  <strong>العربية</strong>
</p>

<p align="center">
  <img src="docs/images/play-light.png" alt="شاشة العزف في TabForge: أوتار مضمّنة في السطر، ومعلومات المقام والكابو، والشريط الجانبي للمكتبة" width="820" />
</p>

> كل أغنية ملف `.cho` مستقل داخل مجلد تختاره أنت. يقرأ TabForge هذه الملفات ويكتبها مباشرة، وقاعدة بيانات SQLite
> ليست سوى فهرس. ضع المجلد في iCloud Drive أو Dropbox أو OneDrive أو Syncthing، وسيرافقك كتاب أغانيك على كل أجهزتك.
>
> الواجهة متاحة بـ 12 لغة وتتبع لغة النظام افتراضيًا، ويمكنك تغييرها من الشريط الجانبي للمكتبة.

---

## الميزات

### العزف

- **التحويل والكابو**: حوّل الأغنية إلى أي من أنصاف النغمات الاثني عشر، واضبط الكابو، وبدّل بين أسماء الأوتار وأرقام ناشفيل. يتبع الباص المائل (slash bass) والتهجئة المتكافئة المقام.
- **مقامات مقترحة**: المقام الأصلي، واقتراحات لصوت الرجل والمرأة، والميزان والإيقاع في أعلى كل أغنية.
- **مخططات الأوتار**: انقر على أي وتر لترى أصابعه على دوزان EADGBE وأوضاعًا بديلة.
- **قراءة دون استخدام اليدين**: تمرير تلقائي، وملء الشاشة، وحجم خط ونمط عرض يُحفظان لكل أغنية.
- **الطباعة**: تخطيط طباعة نظيف للنسخ الورقية.

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="درج الأوتار يعرض أصابع Em7 وأوضاعًا بديلة" width="760" />
</p>

### الكتابة

- **محرران**: محرر CodeMirror لنص ChordPro الخام، إلى جانب محرر مرئي من Tiptap.
- **معاينة حيّة**: تتحدث المدوّنة أثناء الكتابة.
- **الأوتار الأخيرة**: أدرج الأوتار التي استخدمتها للتو بنقرة واحدة.
- **لوحة بيانات الأغنية**: عدّل العنوان والفنان والمقامات والميزان والإيقاع والكابو والوسوم دون لمس التوجيهات.
- **ChordPro دون فقدان**: تُحلَّل البيانات الوصفية والمقاطع والتعليقات والأوتار المضمّنة، وتُحفظ التوجيهات غير المعروفة.

<p align="center">
  <img src="docs/images/editor.png" alt="المحرر يعرض مصدر ChordPro والمعاينة الحيّة وبيانات الأغنية جنبًا إلى جنب" width="760" />
</p>

### المكتبة

- **البحث**: بحث نصي كامل في العناوين والفنانين والكلمات (SQLite FTS5).
- **التنظيم**: تصفية بالوسوم وفرز حسب آخر فتح أو آخر تعديل أو العنوان.
- **الاستيراد والتصدير**: أدخل ملفات `.cho` واحفظها أينما شئت.
- **الفتح باستخدام**: تُفتح ملفات `.cho` و`.chordpro` و`.crd` في TabForge من مدير الملفات أو قائمة المشاركة.

### المزامنة

- **أي مجلد مزامنة**: iCloud Drive وDropbox وOneDrive وSyncthing، دون خادم خاص.
- **دمج ثلاثي**: تُدمج التعديلات من الأجهزة المختلفة سطرًا بسطر.
- **نسخ التعارض**: إذا عُدّلت الأسطر نفسها في الجهتين فلن يضيع شيء؛ تُحفظ تعديلاتك في نسخة منفصلة يمكنك مقارنتها وحسمها.

### على كل شاشة

- تخطيطات متجاوبة لسطح المكتب والجهاز اللوحي والهاتف.
- سمات فاتحة وداكنة وللحبر الإلكتروني.

<p align="center">
  <img src="docs/images/play-dark.png" alt="شاشة العزف بالسمة الداكنة" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="المكتبة على الهاتف" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="المحرر على الهاتف بالسمة الداكنة" width="280" /></td>
  </tr>
</table>

---

## المنصات

| المنصة | موقع المكتبة |
| --- | --- |
| Windows وmacOS وLinux | أي مجلد تختاره؛ كل أغنية ملف `.cho` |
| iOS | صندوق التطبيق المعزول افتراضيًا، أو أي مجلد في تطبيق «الملفات» (iCloud Drive وGoogle Drive وغيرهما) |
| Android | صندوق التطبيق المعزول افتراضيًا، أو مجلد Storage Access Framework (التخزين المحلي وSyncthing وغيرهما) |
| VS Code | الإضافة `tabforge`: دعم لغة ChordPro ومعاينة حيّة للمدوّنة |

تُوسَم إصدارات التطبيق بـ`app-v*` وإصدارات الإضافة بـ`vscode-v*`؛ راجع [`docs/RELEASE.md`](docs/RELEASE.md).

---

## البناء من المصدر

يتطلب Node.js 22.12 أو أحدث. يثبّت المشروع الإصدار 22.17.1 في [`.nvmrc`](.nvmrc)، فشغّل `nvm use` للتبديل.

</div>

```bash
npm install
npm run dev     # front end in the browser, no Rust needed
npm test
npm run build   # every workspace that has a build script
```

<div dir="rtl">

يحاكي وضع التطوير في المتصفح خدمات الملفات والتفضيلات عبر localStorage، لذا يمكن تطوير الواجهة الأمامية دون تثبيت Rust.

يحتاج تطوير Tauri الأصلي إلى سلسلة أدوات Rust المستقرة:

</div>

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

<div dir="rtl">

لإعداد Android وiOS وتحزيمهما، ثبّت سلسلة أدوات كل منصة وفق التوثيق الرسمي لـTauri 2. يجب بناء iOS على macOS باستخدام Xcode.

### Android

ثبّت Android Studio، ثم استخدم SDK Manager لتثبيت Android SDK Platform وPlatform-Tools وBuild-Tools وCommand-line Tools وNDK (Side by side). اضبط `JAVA_HOME` و`ANDROID_HOME` و`NDK_HOME`، ثم شغّل:

</div>

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

<div dir="rtl">

### iOS (على macOS فقط)

ثبّت Xcode الكامل وCocoaPods وأهداف iOS في Rust، ثم شغّل:

</div>

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

<div dir="rtl">

### بنية المستودع

مستودع أحادي (monorepo) يعتمد npm workspaces؛ تُستخدم الحزم المشتركة كمصدر TypeScript مباشرة دون خطوة بناء.

| المسار | الحزمة | المحتوى |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | تحليل ChordPro والتحويل والكابو وأوضاع الأوتار والدمج والمزامنة |
| `packages/viewer` | `@tabforge/viewer` | عارض المدوّنات بـReact ومخططات الأوتار وشريط أدوات العارض ودرج الأوتار و`viewer.css` |
| `apps/app` | `@tabforge/app` | تطبيق React + Tauri (سطح المكتب وAndroid وiOS) |
| `apps/vscode` | `tabforge` | إضافة VS Code: دعم لغة ChordPro والمعاينة الحيّة |

---

## كيف يعمل

### استراتيجية البيانات

- Windows وmacOS وLinux: يختار المستخدم مجلد المدوّنات، وكل أغنية ملف `.cho` مستقل.
- Android وiOS: صندوق التطبيق المعزول افتراضيًا، أو مجلد مربوط (iCloud Drive أو مزوّدو «الملفات» أو أشجار SAF). عند ربط مجلد يعرض التطبيق نسخ أغاني الصندوق المعزول إليه.
- ليست SQLite المصدر المعتمد للمدوّنات؛ فهي تحفظ الفهرس والبحث النصي الكامل والتفضيلات وبيانات الاستعادة فقط (تغطي الترحيلات فهرس المدوّنات وFTS5 وحالة القراءة وأصابع الأوتار والمسودات وحالة المزامنة).
- الكتابة على سطح المكتب شبه ذرّية، مع كشف التعارض عبر SHA-256.

### مجلد المكتبة على الهاتف

على الهاتف، `$APPDATA/songs` هو المكتبة الافتراضية. يمكن للمستخدم ربط مجلد بدلًا منه (في الواجهة: «綁定歌本資料夾»)، فيصبح هو المكتبة كما على سطح المكتب. يتولى الوصول إلى المجلدات الملحق المحلي `apps/app/src-tauri/plugins/library-folder`:

- iOS: أي مجلد من تطبيق «الملفات»، مثل iCloud Drive، أو مزوّد مثل Google Drive يتيح مجلدات هناك. يُحفظ على شكل security-scoped bookmark، وقبل كل فحص تُطلب الأغاني التي لم يُنزّلها iCloud بعد.
- Android: شجرة Storage Access Framework (`content://`) تُحفظ بإذن قراءة وكتابة دائم. لا يتيح تطبيقا Google Drive وDropbox أشجار المجلدات للتطبيقات الأخرى، لذا اختر على Android التخزين المحلي، أو مجلد Syncthing، أو مزوّدًا يدعم `ACTION_OPEN_DOCUMENT_TREE`.

تُنسخ الملفات المستوردة عبر منتقي المستندات في النظام إلى المكتبة الحالية؛ ويُكتب التصدير في الموقع الذي يختاره المستخدم في منتقي النظام.

### الفتح باستخدام

الامتدادات `.cho` و`.chordpro` و`.crd` مسجّلة لدى نظام التشغيل (`bundle.fileAssociations`، إضافة إلى `Info.ios.plist` ومرشّحات intent إضافية في Android للمزوّدين الذين يبلّغون عن نص عادي أو `application/octet-stream`). عند فتح أحدها — بالنقر المزدوج أو «الفتح باستخدام» أو قائمة المشاركة — يسأل التطبيق هل ينسخه إلى المكتبة أم يفتحه في مكانه. عند فتحه في مكانه تُحفظ التعديلات في الملف الأصلي ولا يُضاف إلى المكتبة. وإذا كانت المكتبة تحتوي أغنية بنفس `{x-app-id}`، يعرض الحوار تلك الأغنية بدلًا منه. على Windows وLinux يمرّر التشغيل الثاني ملفاته إلى النافذة المفتوحة (single instance).

### المزامنة

ضع مجلد المدوّنات داخل أي مجلد مزامنة في النظام لمشاركته بين الأجهزة، دون خادم خاص. على سطح المكتب يراقب التطبيق المجلد. وعلى الهاتف، حيث لا توجد مراقبة موثوقة للملفات، يعيد فحص المجلد المربوط عند عودة التطبيق إلى الواجهة وكل 30 ثانية أثناء فتحه. وفي الحالتين يُطابَق كل ملف متغيّر مع آخر نسخة قرأها التطبيق (محفوظة في `file_sync_state.base_source`):

- تغيّر في مكان آخر دون تعديلات محلية: يُعاد تحميله.
- عدّلت الجهتان أسطرًا مختلفة: دمج ثلاثي وحفظ النتيجة.
- عدّلت الجهتان الأسطر نفسها: يبقى الملف على القرص كما هو، وتُحفظ التعديلات المحلية باسم `<العنوان>（衝突副本 <التاريخ الوقت>）.cho` مع الوسم `{x-conflict-of: <المعرّف الأصلي>}`.
- حُذف في مكان آخر: يُزال، أو يُعاد إنشاؤه إن كانت هناك تعديلات محلية غير محفوظة.

تُكتشف أيضًا نسخ التعارض التي تنشئها أدوات المزامنة نفسها (بنفس `{x-app-id}` الخاص بالأصل). وعند فتح نسخة تعارض يمكن استبدال الأصل بها أو حذفها.

---

## الترخيص

يخضع TabForge 譜匠 **لترخيص مزدوج**:

| الترخيص | لمن | الشروط |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | الاستخدام مفتوح المصدر والشخصي والتقييمي والداخلي | يجب على الأعمال المشتقة والنسخ المعدّلة المقدَّمة عبر الشبكة نشر المصدر الكامل بموجب AGPLv3 |
| تجاري | لمن لا يستطيع قبول التزامات AGPL | متاح بشروط مدفوعة، دون التزام بنشر المصدر |

إذا لم يناسب AGPLv3 حالتك، فهناك ترخيص تجاري متاح — راجع [LICENSING.md](LICENSING.md).

Copyright (C) 2026 Johnny Sung

هذا البرنامج برنامج حر: يمكنك إعادة توزيعه و/أو تعديله وفق شروط الإصدار الثالث من رخصة غنو أفيرو العمومية التي نشرتها مؤسسة البرمجيات الحرة. يُوزَّع هذا البرنامج على أمل أن يكون مفيدًا، لكن دون أي ضمان، ولا حتى الضمان الضمني لقابلية التسويق أو الملاءمة لغرض معيّن. راجع رخصة غنو أفيرو العمومية لمزيد من التفاصيل.

</div>
