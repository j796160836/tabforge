import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { isLocale, isRtl, matchLocale, setLocale } from "@tabforge/core/i18n";
import "@tabforge/viewer/viewer.css";
import "./site.css";
import { MESSAGES } from "./locales";
import { Site } from "./Site";

const root = document.getElementById("root")!;
const declared = document.documentElement.lang;

// Element children, not comments: the dev template still holds its <!--app-html--> placeholder.
if (root.firstElementChild && isLocale(declared)) {
  // A prerendered page: the language is the one it was built for.
  setLocale(declared);
  hydrateRoot(root, <StrictMode><Site locale={declared} /></StrictMode>);
} else {
  // The dev server, which serves this template for every path: the language from /tabforge/<locale>/,
  // then ?lang=xx, then the browser's language.
  const fromPath = location.pathname.slice(import.meta.env.BASE_URL.length).split("/")[0];
  const fromQuery = new URLSearchParams(location.search).get("lang");
  const locale = isLocale(fromPath) ? fromPath : isLocale(fromQuery) ? fromQuery : matchLocale(navigator.languages);
  setLocale(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = isRtl(locale) ? "rtl" : "ltr";
  document.title = MESSAGES[locale].meta.title;
  createRoot(root).render(<StrictMode><Site locale={locale} /></StrictMode>);
}
