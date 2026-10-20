import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Node } from "@tiptap/core";
import { useEffect, useRef } from "react";
import type { SongDocument } from "@tabforge/core/types";

interface Props { document: SongDocument; onBodyChange: (lines: string[]) => void; }

function bodyLines(document: SongDocument) {
  return document.blocks.filter((block) => block.type === "line" || block.type === "blank").map((block) => block.type === "line" ? block.raw : "");
}

function linesToHtml(lines: string[]) {
  return lines.map((line) => `<p>${escapeHtml(line).replace(/\[([^\]]+)]/g, '<span data-chord="$1">$1</span>')}</p>`).join("");
}

function escapeHtml(value: string) {
  return value.split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;");
}

export function VisualEditor({ document, onBodyChange }: Props) {
  const internal = useRef(false);
  const editor = useEditor({
    extensions: [StarterKit, ChordNode, Placeholder.configure({ placeholder: "輸入歌詞；和弦請使用 [C] 格式" })],
    content: linesToHtml(bodyLines(document)),
    editorProps: { attributes: { class: "visual-editor-surface", "aria-label": "視覺曲譜編輯器" } },
    onUpdate: ({ editor }) => {
      if (internal.current) return;
      const container = documentFromHtml(editor.getHTML());
      onBodyChange(container);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const next = linesToHtml(bodyLines(document));
    if (editor.getHTML() !== next) {
      internal.current = true;
      editor.commands.setContent(next, { emitUpdate: false });
      internal.current = false;
    }
  }, [document.source, editor]);

  return <div className="visual-editor"><div className="visual-editor-hint">提示：視覺模式保留 ChordPro 的 <code>[和弦]</code> 標記，切回文字模式可精準調整位置。</div><EditorContent editor={editor} /></div>;
}

function documentFromHtml(html: string) {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  return Array.from(parsed.body.children).map((element) => Array.from(element.childNodes).map((node) => {
    if (node instanceof HTMLElement && node.dataset.chord) return `[${node.dataset.chord}]`;
    return node.textContent ?? "";
  }).join(""));
}

const ChordNode = Node.create({
  name: "chord",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() { return { chord: { default: "C", parseHTML: (element) => element.getAttribute("data-chord") } }; },
  parseHTML() { return [{ tag: "span[data-chord]" }]; },
  renderHTML({ node }) { return ["span", { class: "visual-chord", "data-chord": node.attrs.chord }, node.attrs.chord]; },
});
