import * as vscode from "vscode";
import { parseChordPro } from "@tabforge/core/chordpro";
import type { Instrument, SongViewState } from "@tabforge/core/types";
import { defaultViewState, type HostMessage, type PreviewConfig, type PreviewTheme, type WebviewMessage } from "../protocol";

export const PREVIEW_VIEW_TYPE = "tabforge.preview";

interface PanelState {
  uri: string;
}

/** One score preview per document, like the built-in Markdown preview. */
export class PreviewManager implements vscode.WebviewPanelSerializer<PanelState> {
  private readonly previews = new Map<string, Preview>();

  constructor(private readonly context: vscode.ExtensionContext) {
    context.subscriptions.push(
      vscode.window.registerWebviewPanelSerializer(PREVIEW_VIEW_TYPE, this),
      vscode.workspace.onDidChangeTextDocument((event) => this.previews.get(event.document.uri.toString())?.update(event.document)),
      vscode.window.onDidChangeTextEditorSelection((event) => {
        if (!vscode.workspace.getConfiguration("tabforge").get<boolean>("preview.scrollSync", true)) return;
        // Only follow cursor moves the user made, not edits or programmatic reveals.
        if (event.kind === vscode.TextEditorSelectionChangeKind.Command) return;
        this.previews.get(event.textEditor.document.uri.toString())?.reveal(event.selections[0].active.line);
      }),
      vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration("tabforge.preview.theme")) this.previews.forEach((preview) => preview.post({ type: "config", config: previewConfig() }));
      }),
    );
  }

  async show(uri: vscode.Uri, column: vscode.ViewColumn) {
    const existing = this.previews.get(uri.toString());
    if (existing) {
      existing.panel.reveal(column, true);
      return;
    }
    const panel = vscode.window.createWebviewPanel(PREVIEW_VIEW_TYPE, previewTitle(uri), { viewColumn: column, preserveFocus: true }, webviewOptions(this.context));
    await this.attach(panel, uri);
  }

  async deserializeWebviewPanel(panel: vscode.WebviewPanel, state: PanelState | undefined) {
    if (!state?.uri) {
      panel.dispose();
      return;
    }
    panel.webview.options = webviewOptions(this.context);
    await this.attach(panel, vscode.Uri.parse(state.uri));
  }

  private async attach(panel: vscode.WebviewPanel, uri: vscode.Uri) {
    let document: vscode.TextDocument;
    try {
      document = await vscode.workspace.openTextDocument(uri);
    } catch {
      panel.dispose();
      return;
    }
    const preview = new Preview(this.context, panel, document);
    this.previews.set(uri.toString(), preview);
    panel.onDidDispose(() => this.previews.delete(uri.toString()));
  }
}

class Preview {
  private ready = false;

  constructor(private readonly context: vscode.ExtensionContext, readonly panel: vscode.WebviewPanel, private document: vscode.TextDocument) {
    panel.iconPath = vscode.Uri.joinPath(context.extensionUri, "media", "brand-mark.svg");
    panel.webview.html = webviewHtml(panel.webview, context.extensionUri, document.uri.toString());
    panel.webview.onDidReceiveMessage((message: WebviewMessage) => this.receive(message));
  }

  update(document: vscode.TextDocument) {
    this.document = document;
    this.panel.title = previewTitle(document.uri, parseChordPro(document.getText()).metadata.title);
    this.post({ type: "update", source: document.getText(), fileName: fileName(document.uri) });
  }

  reveal(line: number) {
    this.post({ type: "reveal", line });
  }

  post(message: HostMessage) {
    if (this.ready) void this.panel.webview.postMessage(message);
  }

  private receive(message: WebviewMessage) {
    switch (message.type) {
      case "ready": {
        this.ready = true;
        const source = this.document.getText();
        const { metadata } = parseChordPro(source);
        this.panel.title = previewTitle(this.document.uri, metadata.title);
        const saved = this.context.workspaceState.get<SongViewState>(this.stateKey());
        const instrument = vscode.workspace.getConfiguration("tabforge").get<Instrument>("preview.instrument", "guitar");
        this.post({
          type: "init",
          source,
          fileName: fileName(this.document.uri),
          viewState: saved ?? defaultViewState(metadata.capo, instrument),
          lastPlayed: saved?.savedAt ? { transpose: saved.transpose, capo: saved.capo } : null,
          config: previewConfig(),
        });
        break;
      }
      case "viewState":
        void this.context.workspaceState.update(this.stateKey(), { ...message.viewState, savedAt: Date.now() });
        break;
      case "openLine":
        void this.openLine(message.line);
        break;
    }
  }

  /** View state follows the song's {x-app-id} when it has one, so it survives renames and moves. */
  private stateKey() {
    const appId = parseChordPro(this.document.getText()).metadata.appId;
    return /\{x-app-id:/i.test(this.document.getText()) && appId ? `viewState:id:${appId}` : `viewState:uri:${this.document.uri.toString()}`;
  }

  private async openLine(line: number) {
    const visible = vscode.window.visibleTextEditors.find((editor) => editor.document.uri.toString() === this.document.uri.toString());
    const editor = await vscode.window.showTextDocument(this.document, { viewColumn: visible?.viewColumn ?? vscode.ViewColumn.One });
    const position = new vscode.Position(Math.min(line, this.document.lineCount - 1), 0);
    editor.selection = new vscode.Selection(position, position);
    editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  }
}

function previewConfig(): PreviewConfig {
  return { theme: vscode.workspace.getConfiguration("tabforge").get<PreviewTheme>("preview.theme", "auto") };
}

function webviewOptions(context: vscode.ExtensionContext): vscode.WebviewOptions & vscode.WebviewPanelOptions {
  return {
    enableScripts: true,
    retainContextWhenHidden: true,
    localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "dist"), vscode.Uri.joinPath(context.extensionUri, "media")],
  };
}

function fileName(uri: vscode.Uri) {
  return uri.path.split("/").pop() ?? uri.path;
}

function previewTitle(uri: vscode.Uri, title?: string) {
  return `預覽 ${title && title !== "未命名曲譜" ? title : fileName(uri)}`;
}

function webviewHtml(webview: vscode.Webview, extensionUri: vscode.Uri, documentUri: string) {
  const nonce = Array.from({ length: 32 }, () => Math.floor(Math.random() * 36).toString(36)).join("");
  const script = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, "dist", "webview.js"));
  const style = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, "dist", "webview.css"));
  const csp = [
    "default-src 'none'",
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    `img-src ${webview.cspSource} data:`,
    `font-src ${webview.cspSource}`,
    `script-src 'nonce-${nonce}'`,
  ].join("; ");
  // The document URI is kept in the webview state so the serializer can restore the panel after a reload.
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${style}">
  <title>TabForge Preview</title>
</head>
<body>
  <div id="root" data-uri="${escapeAttribute(documentUri)}"></div>
  <script nonce="${nonce}" src="${script}"></script>
</body>
</html>`;
}

function escapeAttribute(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
