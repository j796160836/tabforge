import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { t } from "@tabforge/core/i18n";

interface Props { value: string; onChange: (value: string) => void; dark: boolean; }

export function CodeEditor({ value, onChange, dark }: Props) {
  return (
    <CodeMirror
      className="code-editor"
      value={value}
      height="100%"
      theme={dark ? "dark" : "light"}
      extensions={[markdown()]}
      onChange={onChange}
      basicSetup={{ lineNumbers: true, bracketMatching: true, highlightActiveLine: true, foldGutter: false }}
      aria-label={t("editor.sourceLabel")}
    />
  );
}
