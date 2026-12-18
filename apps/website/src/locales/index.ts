import type { Locale } from "@tabforge/core/i18n";
import { ar } from "./ar";
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import { ja } from "./ja";
import { ko } from "./ko";
import { ptBR } from "./pt-BR";
import { ru } from "./ru";
import type { SiteMessages } from "./types";
import { zhHans } from "./zh-Hans";
import { zhHant } from "./zh-Hant";

export type { Point, SiteMessages } from "./types";

/** Website copy for each of the 12 languages the app supports. */
export const MESSAGES: Record<Locale, SiteMessages> = {
  en, "zh-Hans": zhHans, "zh-Hant": zhHant, ja, ko, es, fr, de, it, "pt-BR": ptBR, ru, ar,
};

/** Fills `{name}` placeholders. */
export function format(template: string, params: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => params[name] ?? match);
}
