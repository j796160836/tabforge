<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="Icono de TabForge" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>Tu cancionero de guitarra, en archivos de texto plano que son tuyos.</strong><br />
  Un editor y visor de ChordPro centrado en archivos y totalmente sin conexión para Windows, macOS, Linux, Android e iOS.<br />
  Sin cuenta, sin servidor, sin ataduras.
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
  <strong>Español</strong> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.pt-BR.md">Português (Brasil)</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <img src="docs/images/play-light.png" alt="Vista de interpretación de TabForge: acordes en línea, tonalidad y cejilla, y la barra lateral de la biblioteca" width="820" />
</p>

> Cada canción es un archivo `.cho` independiente en una carpeta que tú eliges. TabForge lee y escribe
> esos archivos directamente; su base de datos SQLite es solo un índice. Pon la carpeta en iCloud Drive,
> Dropbox, OneDrive o Syncthing y tu cancionero te acompañará en todos tus dispositivos.
>
> La interfaz está disponible en 12 idiomas y sigue el idioma del sistema; puedes cambiarlo en la barra lateral de la biblioteca.

---

## Funciones

### Tocar

- **Transposición y cejilla**: transpón a cualquiera de los 12 semitonos, coloca una cejilla (capo) y alterna entre nombres de acordes y números Nashville. El bajo con barra (slash bass) y la grafía enarmónica se ajustan a la tonalidad.
- **Tonalidades sugeridas**: tonalidad original, sugerencias para voz masculina y femenina, compás y tempo al inicio de cada canción.
- **Diagramas de acordes**: toca cualquier acorde para ver su digitación EADGBE y voicings alternativos.
- **Lectura sin manos**: desplazamiento automático, pantalla completa, y tamaño de letra y modo de visualización recordados por canción.
- **Impresión**: un diseño de impresión limpio para copias en papel.

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="Panel de acordes con la digitación de Em7 y voicings alternativos" width="760" />
</p>

### Escribir

- **Dos editores**: un editor CodeMirror para ChordPro en bruto junto a un editor visual Tiptap.
- **Vista previa en vivo**: la partitura se actualiza mientras escribes.
- **Acordes recientes**: inserta con un toque los acordes que acabas de usar.
- **Panel de datos de la canción**: edita título, artista, tonalidades, compás, tempo, cejilla y etiquetas sin tocar las directivas.
- **ChordPro sin pérdidas**: se analizan metadatos, secciones, comentarios y acordes en línea, y se conservan las directivas desconocidas.

<p align="center">
  <img src="docs/images/editor.png" alt="Editor con el código ChordPro, la vista previa en vivo y los datos de la canción lado a lado" width="760" />
</p>

### Biblioteca

- **Búsqueda**: búsqueda de texto completo en títulos, artistas y letras (SQLite FTS5).
- **Organización**: filtros por etiqueta y orden por abiertos recientemente, modificados recientemente o título.
- **Importar y exportar**: trae archivos `.cho` y guárdalos donde quieras.
- **Abrir con**: los archivos `.cho`, `.chordpro` y `.crd` se abren en TabForge desde el gestor de archivos o el menú de compartir.

### Sincronización

- **Cualquier carpeta sincronizada**: iCloud Drive, Dropbox, OneDrive, Syncthing; sin backend propio.
- **Fusión a tres bandas**: las ediciones hechas en distintos dispositivos se fusionan línea por línea.
- **Copias de conflicto**: si ambos lados cambiaron las mismas líneas, no se pierde nada; tus ediciones se guardan como una copia aparte para compararlas y resolverlas.

### En cualquier pantalla

- Diseños adaptables para escritorio, tableta y teléfono.
- Temas claro, oscuro y de tinta electrónica.

<p align="center">
  <img src="docs/images/play-dark.png" alt="Vista de interpretación con el tema oscuro" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="Biblioteca en el teléfono" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="Editor en el teléfono con el tema oscuro" width="280" /></td>
  </tr>
</table>

---

## Plataformas

| Plataforma | Ubicación de la biblioteca |
| --- | --- |
| Windows, macOS, Linux | Cualquier carpeta que elijas; cada canción es un archivo `.cho` |
| iOS | El sandbox de la app por defecto, o cualquier carpeta de la app Archivos (iCloud Drive, Google Drive, …) |
| Android | El sandbox de la app por defecto, o una carpeta de Storage Access Framework (almacenamiento local, Syncthing, …) |
| VS Code | La extensión `tabforge`: soporte del lenguaje ChordPro y vista previa en vivo de la partitura |

Las versiones de la app se etiquetan como `app-v*` y las de la extensión como `vscode-v*`; consulta [`docs/RELEASE.md`](docs/RELEASE.md).

---

## Compilar desde el código fuente

Se necesita Node.js 22.12 o posterior. El proyecto fija la 22.17.1 en [`.nvmrc`](.nvmrc); ejecuta `nvm use` para cambiar.

```bash
npm install
npm run dev     # front end en el navegador, sin necesidad de Rust
npm test
npm run build   # todos los workspaces que tienen script de build
```

El modo de desarrollo en el navegador emula con localStorage los servicios de archivos y preferencias, así que puedes desarrollar el front end sin instalar Rust.

El desarrollo nativo con Tauri necesita la toolchain estable de Rust:

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Para configurar y empaquetar Android e iOS, instala la toolchain de cada plataforma según la documentación oficial de Tauri 2. iOS debe compilarse en macOS con Xcode.

### Android

Instala Android Studio y, con el SDK Manager, instala Android SDK Platform, Platform-Tools, Build-Tools, Command-line Tools y el NDK (Side by side). Define `JAVA_HOME`, `ANDROID_HOME` y `NDK_HOME` y ejecuta:

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS (solo macOS)

Instala Xcode completo, CocoaPods y los targets de iOS de Rust, y ejecuta:

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### Estructura del repositorio

Un monorepo con npm workspaces; los paquetes compartidos se usan como código TypeScript, sin paso de compilación.

| Ruta | Paquete | Contenido |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | Análisis de ChordPro, transposición, cejilla, voicings de acordes, fusión y sincronización |
| `packages/viewer` | `@tabforge/viewer` | Visor de partituras en React, diagramas de acordes, barra de herramientas, panel de acordes y `viewer.css` |
| `apps/app` | `@tabforge/app` | La app React + Tauri (escritorio, Android, iOS) |
| `apps/vscode` | `tabforge` | La extensión de VS Code: soporte del lenguaje ChordPro y vista previa en vivo |

---

## Cómo funciona

### Estrategia de datos

- Windows, macOS, Linux: el usuario elige una carpeta de partituras y cada canción es un archivo `.cho` independiente.
- Android, iOS: el sandbox de la app por defecto, o una carpeta vinculada (iCloud Drive, proveedores de Archivos, árboles SAF). Al vincular una carpeta, la app ofrece copiar en ella las canciones del sandbox.
- SQLite no es la fuente de verdad de las partituras; solo guarda el índice, la búsqueda de texto completo, las preferencias y los datos de recuperación (las migraciones cubren el índice de partituras, FTS5, el estado de lectura, las digitaciones, los borradores y el estado de sincronización).
- En escritorio, las escrituras son casi atómicas, con detección de conflictos mediante SHA-256.

### Carpeta de biblioteca en móvil

En móvil, `$APPDATA/songs` es la biblioteca por defecto. El usuario puede vincular una carpeta en su lugar (en la interfaz: «綁定歌本資料夾»), que pasa a contener la biblioteca igual que en escritorio. El acceso a carpetas lo gestiona el plugin local `apps/app/src-tauri/plugins/library-folder`:

- iOS: cualquier carpeta de la app Archivos: iCloud Drive o un proveedor como Google Drive que ofrezca carpetas allí. Se recuerda como un security-scoped bookmark; antes de cada escaneo se solicitan las canciones que iCloud aún no ha descargado.
- Android: un árbol de Storage Access Framework (`content://`), conservado con un permiso persistente de lectura y escritura. Las apps de Google Drive y Dropbox no ofrecen árboles de carpetas a otras apps, así que en Android elige el almacenamiento local, una carpeta de Syncthing o un proveedor compatible con `ACTION_OPEN_DOCUMENT_TREE`.

Los archivos importados con el selector de documentos del sistema se copian en la biblioteca actual; las exportaciones se escriben en la ubicación que el usuario elige en el selector del sistema.

### Abrir con

`.cho`, `.chordpro` y `.crd` están registrados en el sistema operativo (`bundle.fileAssociations`, además de `Info.ios.plist` y filtros de intent adicionales en Android para proveedores que informan texto plano o `application/octet-stream`). Al abrir uno —doble clic, «Abrir con» o el menú de compartir— la app pregunta si copiarlo a la biblioteca o abrirlo en su sitio. Si se abre en su sitio, los cambios se guardan en el archivo original y no se añade a la biblioteca. Si la biblioteca ya tiene una canción con el mismo `{x-app-id}`, el diálogo ofrece esa canción. En Windows y Linux, un segundo lanzamiento pasa sus archivos a la ventana en ejecución (single instance).

### Sincronización

Pon la carpeta de partituras dentro de cualquier carpeta sincronizada del sistema para compartirla entre dispositivos, sin backend propio. En escritorio, la app vigila la carpeta. En móvil, donde no hay una vigilancia de archivos fiable, vuelve a escanear la carpeta vinculada cuando la app pasa a primer plano y cada 30 segundos mientras está abierta. En ambos casos, cada archivo modificado se concilia con la última versión que leyó la app (guardada en `file_sync_state.base_source`):

- Cambiado en otro lugar, sin ediciones locales: se recarga.
- Ambos lados editaron líneas distintas: fusión a tres bandas y se guarda el resultado.
- Ambos lados editaron las mismas líneas: se mantiene el archivo tal como está en disco y las ediciones locales se guardan como `<título>（衝突副本 <fecha hora>）.cho`, marcado con `{x-conflict-of: <id original>}`.
- Eliminado en otro lugar: se quita, o se vuelve a crear si había ediciones locales sin guardar.

También se detectan las copias de conflicto creadas por las propias herramientas de sincronización (mismo `{x-app-id}` que el original). Al abrir una copia de conflicto, se ofrece reemplazar el original con ella o eliminarla.

---

## Licencia

TabForge 譜匠 tiene **licencia dual**:

| Licencia | Para quién | Condiciones |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | Uso de código abierto, personal, de evaluación e interno | Las obras derivadas y las versiones modificadas ofrecidas a través de una red deben publicar el código fuente completo bajo AGPLv3 |
| Comercial | Quien no pueda aceptar las obligaciones de la AGPL | Disponible en condiciones de pago, sin obligación de publicar el código fuente |

Si la AGPLv3 no se ajusta a tu caso, hay una licencia comercial disponible; consulta [LICENSING.md](LICENSING.md).

Copyright (C) 2026 Johnny Sung

Este programa es software libre: puedes redistribuirlo y/o modificarlo bajo los términos de la versión 3 de la Licencia Pública General Affero de GNU publicada por la Free Software Foundation. Este programa se distribuye con la esperanza de que sea útil, pero SIN NINGUNA GARANTÍA; ni siquiera la garantía implícita de COMERCIABILIDAD o IDONEIDAD PARA UN PROPÓSITO PARTICULAR. Consulta la Licencia Pública General Affero de GNU para más detalles.
