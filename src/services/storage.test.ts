import { describe, expect, it } from "vitest";
import { ensureStableAppId, sanitizeSongFilename } from "./storage";

describe("mobile song storage helpers", () => {
  it("adds a stable app id only when the source has none", () => {
    const source = "{title: 行動曲譜}\n[C]歌詞";
    const withId = ensureStableAppId(source);
    expect(withId).toMatch(/^\{x-app-id: [0-9a-f-]+}/);
    expect(ensureStableAppId(withId)).toBe(withId);
  });

  it("creates a portable sandbox filename", () => {
    expect(sanitizeSongFilename('夜車: live / demo?')).toBe("夜車_ live _ demo_.cho");
    expect(sanitizeSongFilename("  ")).toBe("未命名曲譜.cho");
  });
});
