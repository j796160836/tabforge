import * as vscode from "vscode";
import { capoConflict, parseChord, parseChordPro, resolveCapoConflict } from "@tabforge/core/chordpro";
import { findVoicings } from "@tabforge/core/chords";
import type { Instrument } from "@tabforge/core/types";
import { chordDiagramSvg, svgDataUri } from "./diagramSvg";

const SELECTOR: vscode.DocumentSelector = { language: "chordpro" };

const COMMON_CHORDS = ["C", "Cm", "C7", "Cmaj7", "D", "Dm", "D7", "Dm7", "E", "Em", "E7", "Em7", "F", "Fm", "Fmaj7", "G", "G7", "Gsus4", "A", "Am", "A7", "Am7", "Bb", "Bm", "Bm7", "B7"];

// [name, description]; the ChordPro standard plus TabForge's x- extensions.
const DIRECTIVES: Array<[string, string]> = [
  ["title", "曲名"], ["subtitle", "副標題"], ["artist", "演出者"], ["composer", "作曲"], ["lyricist", "作詞"], ["arranger", "編曲"],
  ["key", "譜面調性"], ["original_key", "原調"], ["x-male-key", "男調"], ["x-female-key", "女調"],
  ["time", "拍號"], ["tempo", "速度（BPM）"], ["capo", "移調夾"], ["x-tune-down", "降弦半音數（1 或 2），優先於 {capo}"],
  ["x-tags", "標籤，以逗號分隔"], ["x-app-id", "譜匠曲目識別碼"],
  ["comment", "譜面註記"], ["start_of_verse", "主歌開始"], ["end_of_verse", "主歌結束"],
  ["start_of_chorus", "副歌開始"], ["end_of_chorus", "副歌結束"], ["start_of_bridge", "橋段開始"], ["end_of_bridge", "橋段結束"],
  ["start_of_tab", "六線譜開始"], ["end_of_tab", "六線譜結束"], ["start_of_grid", "和弦格開始"], ["end_of_grid", "和弦格結束"],
];

export function registerLanguageFeatures(context: vscode.ExtensionContext) {
  const diagnostics = vscode.languages.createDiagnosticCollection("chordpro");
  const refresh = (document: vscode.TextDocument) => {
    if (document.languageId === "chordpro") diagnostics.set(document.uri, collectDiagnostics(document));
  };
  vscode.workspace.textDocuments.forEach(refresh);
  context.subscriptions.push(
    diagnostics,
    vscode.workspace.onDidOpenTextDocument(refresh),
    vscode.workspace.onDidChangeTextDocument((event) => refresh(event.document)),
    vscode.workspace.onDidCloseTextDocument((document) => diagnostics.delete(document.uri)),
    vscode.languages.registerHoverProvider(SELECTOR, { provideHover }),
    vscode.languages.registerCompletionItemProvider(SELECTOR, { provideCompletionItems }, "[", "{"),
    vscode.languages.registerDocumentSymbolProvider(SELECTOR, { provideDocumentSymbols }),
    vscode.languages.registerCodeActionsProvider(SELECTOR, { provideCodeActions }, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }),
  );
}

const CAPO_CONFLICT = "capo-conflict";

function collectDiagnostics(document: vscode.TextDocument): vscode.Diagnostic[] {
  const parsed = parseChordPro(document.getText());
  const conflict = capoConflict(parsed);
  return parsed.errors.map((issue) => {
    const line = document.lineAt(Math.min(issue.line - 1, document.lineCount - 1));
    const chord = issue.code === "parse.unknownChord" ? String(issue.params?.chord) : undefined;
    const column = chord === undefined ? -1 : line.text.indexOf(`[${chord}]`);
    const range = column >= 0
      ? new vscode.Range(line.lineNumber, column + 1, line.lineNumber, column + 1 + chord!.length)
      : line.range.with(line.range.start.translate(0, line.firstNonWhitespaceCharacterIndex));
    const diagnostic = new vscode.Diagnostic(range, issue.message, issue.severity === "error" ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning);
    diagnostic.source = "譜匠";
    if (conflict && issue.line === conflict.line && issue.code === "parse.capoConflict") diagnostic.code = CAPO_CONFLICT;
    return diagnostic;
  });
}

function provideCodeActions(document: vscode.TextDocument, _range: vscode.Range, context: vscode.CodeActionContext): vscode.CodeAction[] {
  const diagnostic = context.diagnostics.find((item) => item.code === CAPO_CONFLICT);
  if (!diagnostic) return [];
  const source = document.getText();
  const options: Array<["tune-down" | "capo", string]> = [["tune-down", "以 {x-tune-down} 為準，更新 {capo}"], ["capo", "以 {capo} 為準，移除 {x-tune-down}"]];
  return options.map(([keep, title], index) => {
    const action = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
    action.diagnostics = [diagnostic];
    action.isPreferred = index === 0;
    action.edit = new vscode.WorkspaceEdit();
    action.edit.replace(document.uri, fullRange(document), resolveCapoConflict(source, keep));
    return action;
  });
}

/** The [chord] under the cursor, with its range excluding the brackets. */
export function chordAt(document: vscode.TextDocument, position: vscode.Position): { chord: string; range: vscode.Range } | undefined {
  const text = document.lineAt(position.line).text;
  for (const match of text.matchAll(/\[([^\]]+)]/g)) {
    const start = match.index! + 1;
    const end = start + match[1].length;
    if (position.character >= start - 1 && position.character <= end + 1) {
      return { chord: match[1], range: new vscode.Range(position.line, start, position.line, end) };
    }
  }
  return undefined;
}

function provideHover(document: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
  const found = chordAt(document, position);
  if (!found || !parseChord(found.chord)) return undefined;
  const instrument = vscode.workspace.getConfiguration("tabforge").get<Instrument>("preview.instrument", "guitar");
  const voicings = findVoicings(found.chord, instrument).slice(0, 3);
  const markdown = new vscode.MarkdownString();
  markdown.supportHtml = true;
  if (!voicings.length) {
    markdown.appendMarkdown(`**${found.chord}** — 尚未收錄這個按法`);
    return new vscode.Hover(markdown, found.range);
  }
  markdown.appendMarkdown(`**${found.chord}** · ${voicings[0].name}\n\n`);
  markdown.appendMarkdown(voicings.map((voicing) => `<img src="${svgDataUri(chordDiagramSvg(voicing))}" alt="${voicing.name}"/>`).join("&nbsp;&nbsp;"));
  return new vscode.Hover(markdown, found.range);
}

function provideCompletionItems(document: vscode.TextDocument, position: vscode.Position): vscode.CompletionItem[] | undefined {
  const before = document.lineAt(position.line).text.slice(0, position.character);
  const chordPrefix = before.match(/\[([^\]]*)$/);
  if (chordPrefix) {
    const used = new Set<string>();
    for (const match of document.getText().matchAll(/\[([^\]]+)]/g)) if (parseChord(match[1])) used.add(match[1]);
    const range = new vscode.Range(position.translate(0, -chordPrefix[1].length), position);
    const fromSong = [...used].map((chord) => chordItem(chord, range, "0", "本曲已使用"));
    const common = COMMON_CHORDS.filter((chord) => !used.has(chord)).map((chord) => chordItem(chord, range, "1", "常用和弦"));
    return [...fromSong, ...common];
  }
  const directivePrefix = before.match(/^\s*\{([^}:]*)$/);
  if (directivePrefix) {
    const range = new vscode.Range(position.translate(0, -directivePrefix[1].length), position);
    return DIRECTIVES.map(([name, description]) => {
      const item = new vscode.CompletionItem(name, vscode.CompletionItemKind.Keyword);
      item.detail = description;
      item.range = range;
      const takesValue = !name.startsWith("end_of_");
      item.insertText = new vscode.SnippetString(takesValue ? `${name}: $0` : name);
      return item;
    });
  }
  return undefined;
}

function chordItem(chord: string, range: vscode.Range, group: string, detail: string) {
  const item = new vscode.CompletionItem(chord, vscode.CompletionItemKind.Value);
  item.detail = detail;
  item.range = range;
  item.sortText = `${group}${chord}`;
  return item;
}

function provideDocumentSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
  const { blocks, metadata } = parseChordPro(document.getText());
  const symbols: vscode.DocumentSymbol[] = [];
  let open: { symbol: vscode.DocumentSymbol; line: number } | undefined;
  const close = (line: number) => {
    if (!open) return;
    open.symbol.range = new vscode.Range(open.line, 0, line, document.lineAt(line).text.length);
    open = undefined;
  };
  blocks.forEach((block, line) => {
    if (block.type === "section-start") {
      close(Math.max(line - 1, 0));
      const range = document.lineAt(line).range;
      const symbol = new vscode.DocumentSymbol(block.label || block.kind, block.kind, vscode.SymbolKind.Namespace, range, range);
      symbols.push(symbol);
      open = { symbol, line };
    } else if (block.type === "section-end") {
      close(line);
    }
  });
  close(document.lineCount - 1);
  const titleLine = blocks.findIndex((block) => block.type === "directive" && (block.name === "title" || block.name === "t"));
  if (titleLine >= 0) {
    const range = document.lineAt(titleLine).range;
    symbols.unshift(new vscode.DocumentSymbol(metadata.title, metadata.artist, vscode.SymbolKind.File, range, range));
  }
  return symbols;
}

export function fullRange(document: vscode.TextDocument) {
  return new vscode.Range(0, 0, document.lineCount, 0);
}
