import * as vscode from "vscode";
import { createSongSource, parseChordPro } from "@tabforge/core/chordpro";
import { ALL_KEYS, keyAt, pitchDistance, transposeSource } from "@tabforge/core/transpose";
import { fullRange, registerLanguageFeatures } from "./language";
import { PreviewManager } from "./preview";

export function activate(context: vscode.ExtensionContext) {
  const previews = new PreviewManager(context);
  registerLanguageFeatures(context);

  const showPreview = (column: vscode.ViewColumn) => (uri?: vscode.Uri) => {
    const target = uri instanceof vscode.Uri ? uri : vscode.window.activeTextEditor?.document.uri;
    if (!target) {
      void vscode.window.showInformationMessage("請先開啟一份 ChordPro 曲譜。");
      return;
    }
    return previews.show(target, column);
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("tabforge.showPreview", showPreview(vscode.ViewColumn.Active)),
    vscode.commands.registerCommand("tabforge.showPreviewToSide", showPreview(vscode.ViewColumn.Beside)),
    vscode.commands.registerCommand("tabforge.newSong", async () => {
      const document = await vscode.workspace.openTextDocument({ language: "chordpro", content: createSongSource() });
      await vscode.window.showTextDocument(document);
    }),
    vscode.commands.registerTextEditorCommand("tabforge.transposeUp", (editor, builder) => transpose(editor, builder, 1)),
    vscode.commands.registerTextEditorCommand("tabforge.transposeDown", (editor, builder) => transpose(editor, builder, -1)),
    vscode.commands.registerCommand("tabforge.transposeToKey", async () => {
      const editor = vscode.window.activeTextEditor;
      if (editor?.document.languageId !== "chordpro") return;
      const { key } = parseChordPro(editor.document.getText()).metadata;
      const minor = key.match(/^[A-G][#b]?(m(?!aj).*)?$/)?.[1] ?? "";
      const picked = await vscode.window.showQuickPick(ALL_KEYS.map((note) => `${note}${minor}`), { placeHolder: `目前為 ${key} 調，移到哪個調？` });
      if (picked) await editor.edit((builder) => transpose(editor, builder, pitchDistance(key, picked)));
    }),
  );
}

export function deactivate() {}

/**
 * Rewrites the chords of the selection, or of the whole song together with its {key}, by `semitones`.
 */
function transpose(editor: vscode.TextEditor, builder: vscode.TextEditorEdit, semitones: number) {
  if (!semitones) return;
  const { document, selections } = editor;
  const key = parseChordPro(document.getText()).metadata.key;
  const targetKey = keyAt(key, semitones);
  const partial = selections.some((selection) => !selection.isEmpty);
  const ranges = partial ? selections.filter((selection) => !selection.isEmpty) : [fullRange(document)];
  // Each chord is replaced on its own so the cursor, folding and undo history stay put.
  for (const range of ranges) {
    const offset = document.offsetAt(range.start);
    for (const match of document.getText(range).matchAll(/\[([^\]]+)]/g)) {
      const next = transposeSource(match[0], semitones, targetKey);
      if (next === match[0]) continue;
      const start = document.positionAt(offset + match.index!);
      builder.replace(new vscode.Range(start, start.translate(0, match[0].length)), next);
    }
  }
  if (!partial) {
    const keyLine = Array.from({ length: document.lineCount }, (_, line) => document.lineAt(line)).find((line) => /^\{key:\s*[^}]*}$/i.test(line.text.trim()));
    if (keyLine) builder.replace(keyLine.range, `{key: ${targetKey}}`);
  }
  vscode.window.setStatusBarMessage(partial ? `已移調 ${semitones > 0 ? "+" : ""}${semitones}` : `已移到 ${targetKey} 調`, 3000);
}
