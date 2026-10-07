import { describe, expect, it } from "vitest";
import { mergeThreeWay } from "./merge";

const base = ["{title: 夜車}", "{key: G}", "", "[G]末班車穿過雨", "[Em7]沒有寄出的信", "[C]讓夜再慢一點"].join("\n");
const edit = (line: number, value: string, text = base) => text.split("\n").map((current, index) => index === line ? value : current).join("\n");

describe("mergeThreeWay", () => {
  it("takes whichever side changed", () => {
    const ours = edit(3, "[G]末班車穿過大雨");
    expect(mergeThreeWay(base, ours, base)).toEqual({ ok: true, merged: ours });
    expect(mergeThreeWay(base, base, ours)).toEqual({ ok: true, merged: ours });
  });

  it("combines edits to different lines", () => {
    const ours = edit(1, "{key: A}");
    const theirs = edit(5, "[C]讓夜再慢一點點");
    expect(mergeThreeWay(base, ours, theirs)).toEqual({ ok: true, merged: edit(5, "[C]讓夜再慢一點點", ours) });
  });

  it("combines an insertion with a deletion elsewhere", () => {
    const ours = `${base}\n[D]讓故事有終點`;
    const theirs = base.split("\n").filter((_, index) => index !== 4).join("\n");
    const result = mergeThreeWay(base, ours, theirs);
    expect(result).toEqual({ ok: true, merged: `${theirs}\n[D]讓故事有終點` });
  });

  it("accepts identical edits on both sides", () => {
    const both = edit(4, "[Em7]沒寄出的信");
    expect(mergeThreeWay(base, both, both)).toEqual({ ok: true, merged: both });
  });

  it("merges edits to adjacent lines", () => {
    const ours = edit(3, "[G]末班車穿過大雨");
    const theirs = edit(4, "[Em7]沒寄出的信");
    expect(mergeThreeWay(base, ours, theirs)).toEqual({ ok: true, merged: edit(4, "[Em7]沒寄出的信", ours) });
  });

  it("reports a conflict when both sides change the same line differently", () => {
    expect(mergeThreeWay(base, edit(3, "[G]A"), edit(3, "[G]B"))).toEqual({ ok: false, conflicts: 1 });
  });

  it("treats CRLF and LF as the same lines", () => {
    const theirs = edit(5, "[C]改了").split("\n").join("\r\n");
    expect(mergeThreeWay(base, base.split("\n").join("\r\n"), theirs)).toMatchObject({ ok: true });
  });
});
