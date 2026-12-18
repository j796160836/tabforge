import { describe, expect, it } from "vitest";
import { parseChordPro } from "@tabforge/core/chordpro";
import { LOCALES, translate } from "@tabforge/core/i18n";
import { demoSong } from "./Demo";
import { MESSAGES } from "./locales";

describe("demoSong", () => {
  it.each(LOCALES.map((locale) => locale.code))("%s: every label is filled in and the song parses", (code) => {
    const { source } = demoSong(code, MESSAGES[code].demo);
    expect(source).not.toMatch(/@@\w+@@/);
    const song = parseChordPro(source);
    expect(song.metadata.title).not.toBe("");
    expect(song.blocks.length).toBeGreaterThan(5);
  });

  it("translates the section names and subtitle of the English song", () => {
    const { source } = demoSong("ja", MESSAGES.ja.demo);
    expect(source).toContain(`{start_of_verse: ${translate("ja", "section.verse")} 1}`);
    expect(source).toContain(`{start_of_chorus: ${translate("ja", "section.chorus")}}`);
    expect(source).toContain(`{subtitle: ${MESSAGES.ja.demo.songSubtitle}}`);
  });

  it("uses the song written in each Chinese script", () => {
    expect(demoSong("zh-Hant", MESSAGES["zh-Hant"].demo).source).toContain("海岸線練習曲");
    expect(demoSong("zh-Hans", MESSAGES["zh-Hans"].demo).source).toContain("海岸线练习曲");
  });
});
