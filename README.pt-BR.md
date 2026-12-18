<p align="center">
  <img src="apps/app/src-tauri/icons/128x128@2x.png" alt="Ícone do TabForge" width="112" height="112" />
</p>

<h1 align="center">TabForge 譜匠</h1>

<p align="center">
  <strong>Seu songbook de violão, em arquivos de texto puro que são seus.</strong><br />
  Um editor e visualizador de ChordPro centrado em arquivos e totalmente offline para Windows, macOS, Linux, Android e iOS.<br />
  Sem conta, sem servidor, sem aprisionamento.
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
  <strong>Português (Brasil)</strong> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <img src="docs/images/play-light.png" alt="Tela de execução do TabForge: acordes na linha, tom e capotraste, e a barra lateral da biblioteca" width="820" />
</p>

> Cada música é um arquivo `.cho` independente, em uma pasta que você escolhe. O TabForge lê e grava esses
> arquivos diretamente; o banco SQLite é só um índice. Coloque a pasta no iCloud Drive, Dropbox, OneDrive ou
> Syncthing e seu songbook vai com você para todos os dispositivos.
>
> A interface está disponível em 12 idiomas e segue o idioma do sistema; você pode trocá-lo na barra lateral da biblioteca.

---

## Recursos

### Tocar

- **Transposição e capotraste**: transponha para qualquer um dos 12 semitons, defina um capotraste e alterne entre nomes de acordes e números Nashville. O baixo com barra (slash bass) e a grafia enarmônica acompanham o tom.
- **Tons sugeridos**: tom original, sugestões para voz masculina e feminina, compasso e andamento no topo de cada música.
- **Diagramas de acordes**: toque em qualquer acorde para ver a digitação EADGBE e voicings alternativos.
- **Leitura sem as mãos**: rolagem automática, tela cheia, e tamanho da fonte e modo de exibição lembrados por música.
- **Impressão**: um layout de impressão limpo para cópias em papel.

<p align="center">
  <img src="docs/images/chord-drawer.png" alt="Painel de acordes mostrando a digitação de Em7 e voicings alternativos" width="760" />
</p>

### Escrever

- **Dois editores**: um editor CodeMirror para ChordPro bruto ao lado de um editor visual Tiptap.
- **Pré-visualização ao vivo**: a partitura se atualiza enquanto você digita.
- **Acordes recentes**: insira com um toque os acordes que você acabou de usar.
- **Painel de dados da música**: edite título, artista, tons, compasso, andamento, capotraste e tags sem mexer nas diretivas.
- **ChordPro sem perdas**: metadados, seções, comentários e acordes na linha são analisados, e diretivas desconhecidas são preservadas.

<p align="center">
  <img src="docs/images/editor.png" alt="Editor com o código ChordPro, a pré-visualização ao vivo e os dados da música lado a lado" width="760" />
</p>

### Biblioteca

- **Busca**: busca de texto completo em títulos, artistas e letras (SQLite FTS5).
- **Organização**: filtros por tag e ordenação por abertos recentemente, modificados recentemente ou título.
- **Importar e exportar**: traga arquivos `.cho` e grave-os onde quiser.
- **Abrir com**: arquivos `.cho`, `.chordpro` e `.crd` abrem no TabForge pelo gerenciador de arquivos ou pelo menu de compartilhamento.

### Sincronização

- **Qualquer pasta sincronizada**: iCloud Drive, Dropbox, OneDrive, Syncthing — sem backend próprio.
- **Mesclagem de três vias**: edições feitas em dispositivos diferentes são mescladas linha a linha.
- **Cópias de conflito**: quando os dois lados alteraram as mesmas linhas, nada se perde; suas edições são salvas como uma cópia separada para comparar e resolver.

### Em qualquer tela

- Layouts responsivos para desktop, tablet e celular.
- Temas claro, escuro e e-ink.

<p align="center">
  <img src="docs/images/play-dark.png" alt="Tela de execução no tema escuro" width="760" />
</p>

<table align="center">
  <tr>
    <td><img src="docs/images/phone-library-light.png" alt="Biblioteca no celular" width="280" /></td>
    <td><img src="docs/images/phone-editor-dark.png" alt="Editor no celular com o tema escuro" width="280" /></td>
  </tr>
</table>

---

## Plataformas

| Plataforma | Local da biblioteca |
| --- | --- |
| Windows, macOS, Linux | Qualquer pasta que você escolher; cada música é um arquivo `.cho` |
| iOS | O sandbox do app por padrão, ou qualquer pasta do app Arquivos (iCloud Drive, Google Drive, …) |
| Android | O sandbox do app por padrão, ou uma pasta do Storage Access Framework (armazenamento local, Syncthing, …) |
| VS Code | A extensão `tabforge`: suporte à linguagem ChordPro e pré-visualização ao vivo da partitura |

As versões do app usam a tag `app-v*` e as da extensão `vscode-v*`; veja [`docs/RELEASE.md`](docs/RELEASE.md).

---

## Compilar a partir do código-fonte

Requer Node.js 22.12 ou mais recente. O projeto fixa a 22.17.1 no [`.nvmrc`](.nvmrc) — rode `nvm use` para trocar.

```bash
npm install
npm run dev     # front end no navegador, sem precisar de Rust
npm test
npm run build   # todos os workspaces que têm script de build
```

O modo de desenvolvimento no navegador emula os serviços de arquivos e preferências com localStorage, então dá para desenvolver o front end sem instalar Rust.

O desenvolvimento nativo com Tauri precisa da toolchain estável do Rust:

```bash
rustup default stable-msvc   # Windows
npm run tauri dev
```

Para configurar e empacotar Android e iOS, instale a toolchain de cada plataforma conforme a documentação oficial do Tauri 2. O iOS precisa ser compilado no macOS com Xcode.

### Android

Instale o Android Studio e, pelo SDK Manager, instale Android SDK Platform, Platform-Tools, Build-Tools, Command-line Tools e o NDK (Side by side). Defina `JAVA_HOME`, `ANDROID_HOME` e `NDK_HOME` e rode:

```powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android:init
npm run android:dev
npm run android:build
```

### iOS (somente macOS)

Instale o Xcode completo, o CocoaPods e os targets iOS do Rust e rode:

```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
brew install cocoapods
npm run ios:init
npm run ios:dev
npm run ios:build
```

### Estrutura do repositório

Um monorepo com npm workspaces; os pacotes compartilhados são consumidos como código TypeScript, sem etapa de build.

| Caminho | Pacote | Conteúdo |
| --- | --- | --- |
| `packages/core` | `@tabforge/core` | Análise de ChordPro, transposição, capotraste, voicings de acordes, mesclagem e sincronização |
| `packages/viewer` | `@tabforge/viewer` | Visualizador de partituras em React, diagramas de acordes, barra de ferramentas, painel de acordes e `viewer.css` |
| `apps/app` | `@tabforge/app` | O app React + Tauri (desktop, Android, iOS) |
| `apps/vscode` | `tabforge` | A extensão do VS Code: suporte à linguagem ChordPro e pré-visualização ao vivo |

---

## Como funciona

### Estratégia de dados

- Windows, macOS, Linux: o usuário escolhe uma pasta de partituras e cada música é um arquivo `.cho` independente.
- Android, iOS: o sandbox do app por padrão, ou uma pasta vinculada (iCloud Drive, provedores do app Arquivos, árvores SAF). Ao vincular uma pasta, o app oferece copiar para ela as músicas do sandbox.
- O SQLite não é a fonte da verdade das partituras; ele guarda apenas o índice, a busca de texto completo, as preferências e os dados de recuperação (as migrações cobrem o índice de partituras, FTS5, estado de leitura, digitações, rascunhos e estado de sincronização).
- No desktop, as gravações são quase atômicas, com detecção de conflitos por SHA-256.

### Pasta da biblioteca no celular

No celular, `$APPDATA/songs` é a biblioteca padrão. O usuário pode vincular uma pasta no lugar dela (na interface: “綁定歌本資料夾”), que passa a guardar a biblioteca como no desktop. O acesso a pastas fica no plugin local `apps/app/src-tauri/plugins/library-folder`:

- iOS: qualquer pasta do app Arquivos — iCloud Drive ou um provedor como o Google Drive que ofereça pastas ali. Ela é lembrada como um security-scoped bookmark; antes de cada varredura, as músicas que o iCloud ainda não baixou são solicitadas.
- Android: uma árvore do Storage Access Framework (`content://`), mantida com permissão persistente de leitura e gravação. Os apps do Google Drive e do Dropbox não oferecem árvores de pastas a outros apps; por isso, no Android escolha o armazenamento local, uma pasta do Syncthing ou um provedor compatível com `ACTION_OPEN_DOCUMENT_TREE`.

Arquivos importados pelo seletor de documentos do sistema são copiados para a biblioteca atual; as exportações são gravadas no local que o usuário escolher no seletor do sistema.

### Abrir com

`.cho`, `.chordpro` e `.crd` são registrados no sistema operacional (`bundle.fileAssociations`, além do `Info.ios.plist` e de filtros de intent extras no Android para provedores que informam texto puro ou `application/octet-stream`). Ao abrir um deles — clique duplo, “Abrir com” ou menu de compartilhamento — o app pergunta se deve copiá-lo para a biblioteca ou abri-lo no lugar. Aberto no lugar, as edições são salvas no arquivo original e ele não é adicionado à biblioteca. Se a biblioteca já tiver uma música com o mesmo `{x-app-id}`, o diálogo oferece essa música. No Windows e no Linux, uma segunda execução repassa seus arquivos à janela já aberta (single instance).

### Sincronização

Coloque a pasta de partituras dentro de qualquer pasta sincronizada do sistema para compartilhá-la entre dispositivos — sem backend próprio. No desktop, o app monitora a pasta. No celular, onde não há monitoramento de arquivos confiável, ele varre de novo a pasta vinculada quando o app volta ao primeiro plano e a cada 30 segundos enquanto está aberto. Em ambos os casos, cada arquivo alterado é conciliado com a última versão lida pelo app (guardada em `file_sync_state.base_source`):

- Alterado em outro lugar, sem edições locais: recarrega.
- Os dois lados editaram linhas diferentes: mesclagem de três vias e o resultado é salvo.
- Os dois lados editaram as mesmas linhas: o arquivo no disco é mantido como está e as edições locais são salvas como `<título>（衝突副本 <data hora>）.cho`, marcado com `{x-conflict-of: <id original>}`.
- Excluído em outro lugar: é removido, ou recriado se ainda havia edições locais não salvas.

Cópias de conflito criadas pelas próprias ferramentas de sincronização (mesmo `{x-app-id}` do original) também são detectadas. Ao abrir uma cópia de conflito, é possível substituir o original por ela ou excluí-la.

---

## Licença

O TabForge 譜匠 tem **licença dupla**:

| Licença | Para quem | Termos |
| --- | --- | --- |
| [AGPL-3.0-only](LICENSE) | Uso open source, pessoal, de avaliação e interno | Obras derivadas, e versões modificadas oferecidas por rede, devem publicar o código-fonte completo sob a AGPLv3 |
| Comercial | Quem não pode aceitar as obrigações da AGPL | Disponível mediante pagamento, sem obrigação de publicar o código-fonte |

Se a AGPLv3 não servir para o seu caso, há uma licença comercial disponível — veja [LICENSING.md](LICENSING.md).

Copyright (C) 2026 Johnny Sung

Este programa é software livre: você pode redistribuí-lo e/ou modificá-lo sob os termos da versão 3 da Licença Pública Geral Affero GNU, publicada pela Free Software Foundation. Este programa é distribuído na esperança de que seja útil, mas SEM QUALQUER GARANTIA; sem sequer a garantia implícita de COMERCIABILIDADE ou ADEQUAÇÃO A UMA FINALIDADE ESPECÍFICA. Consulte a Licença Pública Geral Affero GNU para mais detalhes.
