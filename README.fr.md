<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="Icône de TabForge" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>Votre recueil de guitare, en fichiers texte brut qui vous appartiennent.</strong><br />
  Un éditeur et lecteur ChordPro centré sur les fichiers et entièrement hors ligne, pour Windows, macOS, Linux, Android et iOS.<br />
  Pas de compte, pas de serveur, aucun enfermement.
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
  <strong>Français</strong> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.pt-BR.md">Português (Brasil)</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <img src="docs/images/play-light.png" alt="Vue de jeu de TabForge : accords en ligne, tonalité et capodastre, et barre latérale de la bibliothèque" width="820" />
</p>

> Chaque chanson est un fichier `.cho` autonome, dans un dossier que vous choisissez. TabForge lit et écrit
> directement ces fichiers ; sa base SQLite n'est qu'un index. Placez le dossier dans iCloud Drive, Dropbox,
> OneDrive ou Syncthing, et votre recueil vous suit sur tous vos appareils.
>
> L'interface est disponible en 12 langues et suit la langue du système ; vous pouvez la changer dans la barre latérale de la bibliothèque.

---

## Fonctionnalités

### Jouer

- **Transposition et capodastre** : transposez sur les 12 demi-tons, réglez un capodastre et basculez entre noms d'accords et chiffres Nashville. La basse sous slash et l'orthographe enharmonique suivent la tonalité.
- **Tonalités suggérées** : tonalité d'origine, suggestions pour voix d'homme et de femme, mesure et tempo en tête de chaque chanson.
- **Diagrammes d'accords** : touchez un accord pour voir son doigté EADGBE et d'autres positions.
- **Lecture mains libres** : défilement automatique, plein écran, taille de police et mode d'affichage mémorisés pour chaque chanson.
- **Impression** : une mise en page soignée pour le papier.

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="Tiroir d'accords montrant le doigté de Em7 et d'autres positions" width="760" />
</p>

### Écrire

- **Deux éditeurs** : un éditeur CodeMirror pour le ChordPro brut, aux côtés d'un éditeur visuel Tiptap.
- **Aperçu en direct** : la partition se met à jour pendant la saisie.
- **Accords récents** : insérez d'un geste les accords que vous venez d'utiliser.
- **Panneau d'informations** : modifiez titre, artiste, tonalités, mesure, tempo, capodastre et étiquettes sans toucher aux directives.
- **ChordPro sans perte** : métadonnées, sections, commentaires et accords en ligne sont analysés, et les directives inconnues sont conservées.

<p align="center">
  <img src="docs/images/editor.png" alt="Éditeur avec la source ChordPro, l'aperçu en direct et les informations de la chanson côte à côte" width="760" />
</p>

### Bibliothèque

- **Recherche** : recherche plein texte dans les titres, artistes et paroles (SQLite FTS5).
- **Organisation** : filtres par étiquette et tri par ouverture récente, modification récente ou titre.
- **Import et export** : importez des fichiers `.cho` et exportez-les où vous voulez.
- **Ouvrir avec** : les fichiers `.cho`, `.chordpro` et `.crd` s'ouvrent dans TabForge depuis le gestionnaire de fichiers ou la feuille de partage.

### Synchronisation

- **N'importe quel dossier synchronisé** : iCloud Drive, Dropbox, OneDrive, Syncthing — sans backend dédié.
- **Fusion à trois voies** : les modifications faites sur différents appareils sont fusionnées ligne par ligne.
- **Copies de conflit** : si les deux côtés ont modifié les mêmes lignes, rien n'est perdu ; vos modifications sont enregistrées dans une copie séparée à comparer et résoudre.

### Sur tous les écrans

- Mises en page adaptatives pour ordinateur, tablette et téléphone.
- Thèmes clair, sombre et encre électronique.

<p align="center">
  <img src="docs/images/play-dark.png" alt="Vue de jeu avec le thème sombre" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="Bibliothèque sur téléphone" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="Éditeur sur téléphone avec le thème sombre" width="280" /></td>
  </tr>
</table>

---

## Plateformes

| Plateforme | Emplacement de la bibliothèque |
| --- | --- |
| Windows, macOS, Linux | N'importe quel dossier ; chaque chanson est un fichier `.cho` |
| iOS | Le bac à sable de l'app par défaut, ou n'importe quel dossier de l'app Fichiers (iCloud Drive, Google Drive, …) |
| Android | Le bac à sable de l'app par défaut, ou un dossier Storage Access Framework (stockage local, Syncthing, …) |
| VS Code | L'extension `tabforge` : prise en charge du langage ChordPro et aperçu en direct de la partition |

Les versions de l'app portent l'étiquette `app-v*` et celles de l'extension `vscode-v*` ; voir [`docs/RELEASE.md`](docs/RELEASE.md).

---

## Compiler depuis les sources

Node.js 22.12 ou plus récent est requis. Le projet fixe la 22.17.1 dans [`.nvmrc`](.nvmrc) — lancez `nvm use` pour basculer.

```bash
npm install
npm run dev     # front end dans le navigateur, sans Rust
npm test
npm run build   # tous les workspaces qui ont un script de build
```

Le mode de développement dans le navigateur émule les services de fichiers et de préférences avec localStorage ; on peut donc développer le front end sans installer Rust.

Le développement Tauri natif nécessite la toolchain stable de Rust :

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Pour configurer et empaqueter Android et iOS, installez la toolchain de chaque plateforme selon la documentation officielle de Tauri 2. iOS doit être compilé sur macOS avec Xcode.

### Android

Installez Android Studio, puis, avec le SDK Manager, Android SDK Platform, Platform-Tools, Build-Tools, Command-line Tools et le NDK (Side by side). Définissez `JAVA_HOME`, `ANDROID_HOME` et `NDK_HOME`, puis lancez :

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS (macOS uniquement)

Installez Xcode complet, CocoaPods et les cibles iOS de Rust, puis lancez :

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### Structure du dépôt

Un monorepo npm workspaces ; les paquets partagés sont consommés sous forme de sources TypeScript, sans étape de build.

| Chemin | Paquet | Contenu |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | Analyse ChordPro, transposition, capodastre, positions d'accords, fusion et synchronisation |
| `packages/viewer` | `@tabforge/viewer` | Lecteur de partitions React, diagrammes d'accords, barre d'outils, tiroir d'accords et `viewer.css` |
| `apps/app` | `@tabforge/app` | L'application React + Tauri (ordinateur, Android, iOS) |
| `apps/vscode` | `tabforge` | L'extension VS Code : prise en charge du langage ChordPro et aperçu en direct |

---

## Fonctionnement

### Stratégie de données

- Windows, macOS, Linux : l'utilisateur choisit un dossier de partitions, et chaque chanson est un fichier `.cho` autonome.
- Android, iOS : le bac à sable de l'app par défaut, ou un dossier lié (iCloud Drive, fournisseurs de Fichiers, arborescences SAF). Lier un dossier propose d'y copier les chansons du bac à sable.
- SQLite n'est pas la source de vérité des partitions ; il ne contient que l'index, la recherche plein texte, les préférences et les données de récupération (les migrations couvrent l'index des partitions, FTS5, l'état de lecture, les doigtés, les brouillons et l'état de synchronisation).
- Sur ordinateur, les écritures sont quasi atomiques, avec détection des conflits par SHA-256.

### Dossier de bibliothèque sur mobile

Sur mobile, `$APPDATA/songs` est la bibliothèque par défaut. L'utilisateur peut lier un dossier à la place (dans l'interface : « 綁定歌本資料夾 »), qui contient alors la bibliothèque comme sur ordinateur. L'accès aux dossiers est assuré par le plugin local `apps/app/src-tauri/plugins/library-folder` :

- iOS : n'importe quel dossier de l'app Fichiers — iCloud Drive, ou un fournisseur comme Google Drive qui y propose des dossiers. Il est mémorisé sous forme de security-scoped bookmark ; avant chaque analyse, les chansons qu'iCloud n'a pas encore téléchargées sont demandées.
- Android : une arborescence Storage Access Framework (`content://`), conservée avec une autorisation persistante de lecture/écriture. Les apps Google Drive et Dropbox ne proposent pas d'arborescence aux autres apps ; sur Android, choisissez donc le stockage local, un dossier Syncthing ou un fournisseur compatible avec `ACTION_OPEN_DOCUMENT_TREE`.

Les fichiers importés via le sélecteur de documents du système sont copiés dans la bibliothèque actuelle ; les exports sont écrits à l'emplacement choisi par l'utilisateur dans le sélecteur du système.

### Ouvrir avec

`.cho`, `.chordpro` et `.crd` sont enregistrés auprès du système (`bundle.fileAssociations`, plus `Info.ios.plist` et des filtres d'intent Android supplémentaires pour les fournisseurs qui signalent du texte brut ou `application/octet-stream`). À l'ouverture d'un fichier — double-clic, « Ouvrir avec » ou feuille de partage — l'app demande s'il faut le copier dans la bibliothèque ou l'ouvrir sur place. Ouvert sur place, les modifications sont enregistrées dans le fichier d'origine et il n'est pas ajouté à la bibliothèque. Si la bibliothèque contient déjà une chanson avec le même `{x-app-id}`, la boîte de dialogue propose plutôt cette chanson. Sous Windows et Linux, un second lancement transmet ses fichiers à la fenêtre déjà ouverte (single instance).

### Synchronisation

Placez le dossier de partitions dans n'importe quel dossier synchronisé du système pour le partager entre appareils — sans backend dédié. Sur ordinateur, l'app surveille le dossier. Sur mobile, faute de surveillance fiable des fichiers, elle réanalyse le dossier lié quand l'app revient au premier plan et toutes les 30 secondes tant qu'elle est ouverte. Dans les deux cas, chaque fichier modifié est réconcilié avec la dernière version lue par l'app (conservée dans `file_sync_state.base_source`) :

- Modifié ailleurs, sans modification locale : rechargement.
- Les deux côtés ont modifié des lignes différentes : fusion à trois voies et enregistrement du résultat.
- Les deux côtés ont modifié les mêmes lignes : le fichier sur disque est conservé tel quel, et les modifications locales sont enregistrées sous `<titre>（衝突副本 <date heure>）.cho`, marqué par `{x-conflict-of: <id d'origine>}`.
- Supprimé ailleurs : retiré, ou recréé si des modifications locales n'étaient pas encore enregistrées.

Les copies de conflit créées par les outils de synchronisation eux-mêmes (même `{x-app-id}` que l'original) sont aussi détectées. Ouvrir une copie de conflit propose de remplacer l'original par celle-ci ou de la supprimer.

---

## Licence

TabForge 譜匠 est proposé sous **double licence** :

| Licence | Pour qui | Conditions |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | Usage open source, personnel, d'évaluation et interne | Les œuvres dérivées, et les versions modifiées proposées via un réseau, doivent publier l'intégralité du code source sous AGPLv3 |
| Commerciale | Quiconque ne peut accepter les obligations de l'AGPL | Disponible à titre payant, sans obligation de publier le code source |

Si l'AGPLv3 ne convient pas à votre usage, une licence commerciale est disponible — voir [LICENSING.md](LICENSING.md).

Copyright (C) 2026 Johnny Sung

Ce programme est un logiciel libre : vous pouvez le redistribuer et/ou le modifier selon les termes de la version 3 de la Licence publique générale GNU Affero publiée par la Free Software Foundation. Ce programme est distribué dans l'espoir qu'il sera utile, mais SANS AUCUNE GARANTIE ; sans même la garantie implicite de QUALITÉ MARCHANDE ou d'ADÉQUATION À UN USAGE PARTICULIER. Consultez la Licence publique générale GNU Affero pour plus de détails.
