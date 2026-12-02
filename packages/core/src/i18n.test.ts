import { afterEach, describe, expect, it } from "vitest";
import { capoLabel } from "./capo";
import { parseChordPro } from "./chordpro";
import { LOCALES, getLocale, matchLocale, setLocale, t, translate, type MessageKey } from "./i18n";
import { en } from "./locales/en";

const initial = getLocale();
afterEach(() => setLocale(initial));

/** Placeholders a message uses, rendered with sample values so plural functions are covered too. */
function placeholders(text: string) {
  return [...text.matchAll(/\{([\w-]+)\}/g)].map((match) => match[1]).filter((name) => !["capo:", "x-tune-down:"].includes(name)).sort();
}

describe("matchLocale", () => {
  it("maps browser languages onto the supported locales", () => {
    expect(matchLocale(["zh-TW"])).toBe("zh-Hant");
    expect(matchLocale(["zh-Hant-HK"])).toBe("zh-Hant");
    expect(matchLocale(["zh-CN"])).toBe("zh-Hans");
    expect(matchLocale(["zh"])).toBe("zh-Hans");
    expect(matchLocale(["pt-PT"])).toBe("pt-BR");
    expect(matchLocale(["ja-JP"])).toBe("ja");
    expect(matchLocale(["nl-NL", "de-AT"])).toBe("de");
    expect(matchLocale(["nl-NL"])).toBe("en");
    expect(matchLocale([])).toBe("en");
  });
});

describe("catalogs", () => {
  const keys = Object.keys(en) as MessageKey[];
  for (const { code } of LOCALES) {
    it(`${code} keeps every placeholder of the English message`, () => {
      for (const key of keys) {
        const raw = (template: string) => placeholders(template);
        const sample = { count: 2 };
        const source = typeof en[key] === "function" ? (en[key] as (p: typeof sample) => string)(sample) : en[key] as string;
        const target = translate(code, key, sample);
        // `count` is filled by plural messages; every other placeholder must survive translation.
        expect(raw(target).filter((name) => name !== "count"), `${code} ${key}`).toEqual(raw(source).filter((name) => name !== "count"));
      }
    });
  }
});

describe("t", () => {
  it("fills placeholders and keeps ChordPro braces", () => {
    setLocale("en");
    expect(t("parse.capoConflict", { capo: 11, tuneDown: 1, label: "x", equivalent: 11 })).toBe("{capo: 11} and {x-tune-down: 1} don't match. TabForge goes with x (it should be {capo: 11}).");
  });

  it("uses plural forms", () => {
    setLocale("en");
    expect(t("notice.imported", { count: 1 })).toBe("Imported 1 song");
    setLocale("ru");
    expect(t("notice.imported", { count: 5 })).toBe("Импортировано: 5 песен");
  });

  it("translates core labels and parse issues", () => {
    setLocale("en");
    expect([-2, -1, 0, 3].map(capoLabel)).toEqual(["Tuned down 1 step", "Tuned down ½ step", "No capo", "Capo 3"]);
    const document = parseChordPro("[H#]x");
    expect(document.errors[0]).toMatchObject({ code: "parse.unknownChord", params: { chord: "H#" }, message: "Unrecognized chord: H#" });
    expect(parseChordPro("").metadata.title).toBe("Untitled song");
  });
});
