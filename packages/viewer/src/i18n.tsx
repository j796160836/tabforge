import { Fragment, useSyncExternalStore, type ReactNode } from "react";
import { getLocale, subscribeLocale, t, type Locale, type MessageKey, type Params } from "@tabforge/core/i18n";

/** Current UI language; components calling this re-render when it changes. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribeLocale, getLocale, getLocale);
}

/** Like `t`, but `{name}` placeholders can be filled with elements such as `<code>`. */
export function tx(key: MessageKey, params: Record<string, ReactNode>): ReactNode {
  const text: Params = {};
  for (const [name, value] of Object.entries(params)) if (typeof value === "string" || typeof value === "number") text[name] = value;
  return t(key, text).split(/\{([\w-]+)\}/).map((part, index) => <Fragment key={index}>{index % 2 && part in params ? params[part] : index % 2 ? `{${part}}` : part}</Fragment>);
}
