// Runs inside the VS Code extension host against the samples folder.
const assert = require("node:assert");
const path = require("node:path");
const vscode = require("vscode");

const samples = path.resolve(__dirname, "../../samples");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function check(name, test) {
  await test();
  console.log(`  ✓ ${name}`);
}

exports.run = async function run() {
  const document = await vscode.workspace.openTextDocument(path.join(samples, "sample-1.cho"));
  const editor = await vscode.window.showTextDocument(document);
  await vscode.extensions.getExtension("j796160836.tabforge").activate();

  await check("recognises .cho files as ChordPro", () => assert.strictEqual(document.languageId, "chordpro"));

  await check("shows a chord diagram on hover", async () => {
    const line = document.getText().split("\n").findIndex((text) => text.startsWith("[C]晨光"));
    const hovers = await vscode.commands.executeCommand("vscode.executeHoverProvider", document.uri, new vscode.Position(line, 1));
    const text = hovers.flatMap((hover) => hover.contents.map((content) => content.value ?? String(content))).join("");
    assert.match(text, /\*\*C\*\*/);
    assert.match(text, /data:image\/svg\+xml;base64,/);
  });

  await check("completes chords inside brackets", async () => {
    const position = new vscode.Position(document.lineCount - 1, 0);
    await editor.edit((builder) => builder.insert(position, "\n["));
    const end = document.lineAt(document.lineCount - 1).range.end;
    const list = await vscode.commands.executeCommand("vscode.executeCompletionItemProvider", document.uri, end, "[");
    assert.ok(list.items.some((item) => item.label === "Em7"));
    await vscode.commands.executeCommand("undo");
  });

  await check("outlines the song sections", async () => {
    const symbols = await vscode.commands.executeCommand("vscode.executeDocumentSymbolProvider", document.uri);
    assert.deepStrictEqual(symbols.map((symbol) => symbol.name), ["海岸線練習曲", "主歌 1", "副歌"]);
  });

  await check("transposes the whole song and its key", async () => {
    await vscode.commands.executeCommand("tabforge.transposeUp");
    await vscode.commands.executeCommand("tabforge.transposeUp");
    const text = document.getText();
    assert.match(text, /^\{key: D}$/m);
    assert.match(text, /\[D]晨光/);
    assert.match(text, /\[F#m7]城市/);
    assert.match(text, /^\{original_key: C}$/m);
    await vscode.commands.executeCommand("tabforge.transposeDown");
    await vscode.commands.executeCommand("tabforge.transposeDown");
    assert.match(document.getText(), /^\{key: C}$/m);
    assert.match(document.getText(), /\[Em7]城市/);
  });

  await check("reports unknown chords and offers capo conflict fixes", async () => {
    const conflict = await vscode.workspace.openTextDocument({ language: "chordpro", content: "{title: t}\n{capo: 3}\n{x-tune-down: 1}\n[Hm]歌詞\n" });
    await wait(300);
    const diagnostics = vscode.languages.getDiagnostics(conflict.uri);
    assert.ok(diagnostics.some((item) => item.message.includes("Hm") && item.range.start.line === 3 && item.range.start.character === 1));
    const capo = diagnostics.find((item) => item.code === "capo-conflict");
    assert.ok(capo, "capo conflict diagnostic");
    const actions = await vscode.commands.executeCommand("vscode.executeCodeActionProvider", conflict.uri, capo.range);
    assert.strictEqual(actions.filter((action) => action.title.includes("x-tune-down")).length, 2);
  });

  await check("opens the score preview beside the editor", async () => {
    await vscode.window.showTextDocument(document);
    await vscode.commands.executeCommand("tabforge.showPreviewToSide");
    await wait(1500);
    const tabs = vscode.window.tabGroups.all.flatMap((group) => group.tabs);
    const preview = tabs.find((tab) => tab.input instanceof vscode.TabInputWebview && tab.input.viewType.endsWith("tabforge.preview"));
    assert.ok(preview, "preview tab");
    assert.match(preview.label, /海岸線練習曲/);
  });

  await check("creates a new song", async () => {
    await vscode.commands.executeCommand("tabforge.newSong");
    const active = vscode.window.activeTextEditor.document;
    assert.strictEqual(active.languageId, "chordpro");
    assert.match(active.getText(), /\{start_of_verse: 主歌}/);
  });

  await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
};
