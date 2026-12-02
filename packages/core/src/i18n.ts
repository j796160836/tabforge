import { ar } from "./locales/ar";
import { de } from "./locales/de";
import { en, type MessageKey, type Messages } from "./locales/en";
import { es } from "./locales/es";
import { fr } from "./locales/fr";
import { it } from "./locales/it";
import { ja } from "./locales/ja";
import { ko } from "./locales/ko";
import { ptBR } from "./locales/pt-BR";
import { ru } from "./locales/ru";
import type { Params } from "./locales/types";
import { zhHans } from "./locales/zh-Hans";
import { zhHant } from "./locales/zh-Hant";

export type { MessageKey, Params };

/** Supported UI languages, each with its name in that language. */
export const LOCALES = [
  { code: "en", name: "English" },
  { code: "zh-Hans", name: "简体中文" },
  { code: "zh-Hant", name: "繁體中文" },
  { code: "ja", name: "日本語" },
  { code: "ko", name: "한국어" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "it", name: "Italiano" },
  { code: "pt-BR", name: "Português (Brasil)" },
  { code: "ru", name: "Русский" },
  { code: "ar", name: "العربية" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

const CATALOGS: Record<Locale, Messages> = {
  en, "zh-Hans": zhHans, "zh-Hant": zhHant, ja, ko, es, fr, de, it, "pt-BR": ptBR, ru, ar,
};

// Traditional Chinese until a host sets the language, so callers that never do keep the original wording.
let current: Locale = "zh-Hant";
const listeners = new Set<() => void>();

export function getLocale(): Locale { return current; }

export function setLocale(locale: Locale) {
  if (locale === current) return;
  current = locale;
  listeners.forEach((listener) => listener());
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((locale) => locale.code === value);
}

export function isRtl(locale: Locale = current) { return locale === "ar"; }

/** Best supported locale for BCP 47 tags such as `navigator.languages`, falling back to English. */
export function matchLocale(tags: readonly string[]): Locale {
  for (const tag of tags) {
    const lower = tag.toLowerCase();
    const [language] = lower.split(/[-_]/);
    if (language === "zh") return /hant|[-_](tw|hk|mo)\b/.test(lower) ? "zh-Hant" : "zh-Hans";
    if (language === "pt") return "pt-BR";
    const found = LOCALES.find((locale) => locale.code === language);
    if (found) return found.code;
  }
  return "en";
}

/** The message for `key` in the current language, with `{name}` placeholders filled from `params`. */
export function t(key: MessageKey, params: Params = {}): string {
  return translate(current, key, params);
}

export function translate(locale: Locale, key: MessageKey, params: Params = {}): string {
  const message = CATALOGS[locale][key] ?? en[key];
  const text = typeof message === "function" ? message(params) : message;
  // Unknown placeholders stay as written, so ChordPro braces like "{capo: 2}" survive.
  return text.replace(/\{([\w-]+)\}/g, (match, name: string) => name in params ? String(params[name]) : match);
}
