import { runTests } from "@vscode/test-electron";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
// Prefer a locally installed VS Code; otherwise @vscode/test-electron downloads one.
const local = "/Applications/Visual Studio Code.app/Contents/MacOS/Code";

await runTests({
  vscodeExecutablePath: existsSync(local) ? local : undefined,
  extensionDevelopmentPath: root,
  extensionTestsPath: path.join(root, "test/integration/suite.cjs"),
  launchArgs: [path.join(root, "samples"), "--disable-extensions", "--skip-welcome", "--skip-release-notes"],
});
