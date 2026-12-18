import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { LOCALES, isRtl, setLocale, type Locale } from "@tabforge/core/i18n";
import { MESSAGES } from "./locales";
import { Site, localeUrl } from "./Site";

export const SITE_ORIGIN = "https://j796160836.github.io";

export { LOCALES };

/** The page body and <head> tags for one language, used by scripts/prerender.mjs. */
export function render(locale: Locale) {
  setLocale(locale);
  const copy = MESSAGES[locale];
  const html = renderToString(<StrictMode><Site locale={locale} /></StrictMode>);
  const url = SITE_ORIGIN + localeUrl(locale);
  const alternates = LOCALES.map((item) => `<link rel="alternate" hreflang="${item.code}" href="${SITE_ORIGIN}${localeUrl(item.code)}" />`);
  alternates.push(`<link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${localeUrl("en")}" />`);
  const head = [
    `<title>${escape(copy.meta.title)}</title>`,
    `<meta name="description" content="${escape(copy.meta.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...alternates,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="TabForge 譜匠" />`,
    `<meta property="og:title" content="${escape(copy.meta.title)}" />`,
    `<meta property="og:description" content="${escape(copy.meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${locale.replace("-", "_")}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
  return { html, head, lang: locale, dir: isRtl(locale) ? "rtl" : "ltr" };
}

function escape(text: string) {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
