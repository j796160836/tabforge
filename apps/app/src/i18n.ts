import { isLocale, isRtl, matchLocale, setLocale, t, type Locale, type MessageKey } from "@tabforge/core/i18n";

/** The user's language choice: a locale, or "system" to follow the OS / browser language. */
export type LocalePreference = Locale | "system";

const STORAGE_KEY = "guitar-score.locale";

export function loadLocalePreference(): LocalePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isLocale(stored) ? stored : "system";
  } catch { return "system"; }
}

export function saveLocalePreference(preference: LocalePreference) {
  try {
    if (preference === "system") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, preference);
  } catch { /* preference only */ }
}

export function resolveLocale(preference: LocalePreference): Locale {
  return preference === "system" ? matchLocale(navigator.languages?.length ? navigator.languages : [navigator.language]) : preference;
}

/** Switches the UI language and the document's language, direction, and titles to match. */
export function applyLocale(locale: Locale) {
  setLocale(locale);
  const root = document.documentElement;
  root.lang = locale;
  root.dir = isRtl(locale) ? "rtl" : "ltr";
  document.title = t("app.windowTitle");
  document.querySelector('meta[name="description"]')?.setAttribute("content", t("app.description"));
  if (window.__TAURI_INTERNALS__) {
    void import("@tauri-apps/api/window").then(({ getCurrentWindow }) => getCurrentWindow().setTitle(t("app.windowTitle"))).catch(() => {});
  }
}

const ERROR_CODES = new Set([
  "FILE_CONFLICT", "FOLDER_LOST", "LIBRARY_UNAVAILABLE", "INVALID_PATH", "NOT_A_SONG", "NOT_IN_SANDBOX", "NO_LIBRARY",
  "OPENED_FILE", "READ_FAILED", "WRITE_FAILED", "CREATE_FAILED", "DELETE_FAILED", "PERMISSION_FAILED", "BOOKMARK_FAILED",
]);

/**
 * Readable text for an error from storage or the native side. Those report "CODE" or "CODE: detail";
 * known codes are translated and keep the detail (usually the OS message), anything else is shown as is.
 */
export function describeError(error: unknown): string {
  const text = String(error).replace(/^Error:\s*/, "");
  const match = text.match(/^([A-Z_]+)(?::\s*(.*))?$/s);
  if (!match || !ERROR_CODES.has(match[1])) return text;
  const message = t(`error.${match[1]}` as MessageKey);
  return match[2] ? `${message} (${match[2]})` : message;
}

declare global { interface Window { __TAURI_INTERNALS__?: unknown } }
