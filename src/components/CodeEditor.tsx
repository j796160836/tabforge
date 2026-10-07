import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";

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
      aria-label="ChordPro 原始碼編輯器"
    />
  );
}
