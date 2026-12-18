import { describe, expect, it } from "vitest";
import { LOCALES } from "@tabforge/core/i18n";
import { MESSAGES } from "./index";
import { en } from "./en";

/** Structure of a value: object keys, array lengths and placeholders, without the wording. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, shape(item)]));
  if (typeof value === "string") return (value.match(/\{\w+\}/g) ?? []).sort();
  return typeof value;
}

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("website locales", () => {
  it("covers every app locale", () => {
    expect(Object.keys(MESSAGES).sort()).toEqual(LOCALES.map((locale) => locale.code).sort());
  });

  it.each(LOCALES.map((locale) => locale.code))("%s has the same keys, list lengths and placeholders as English", (code) => {
    expect(shape(MESSAGES[code])).toEqual(shape(en));
  });

  it.each(LOCALES.map((locale) => locale.code))("%s has no empty strings", (code) => {
    expect(strings(MESSAGES[code]).filter((text) => !text.trim())).toEqual([]);
  });
});
