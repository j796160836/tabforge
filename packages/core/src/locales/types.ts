export type Params = Record<string, string | number>;
/** A plain string with `{name}` placeholders, or a function for messages that need plural forms. */
export type Message = string | ((params: Params) => string);

/** Picks the CLDR plural form of `count` for `locale` and fills in `{count}`. */
export function plural(locale: string) {
  const rules = new Intl.PluralRules(locale);
  return (count: number, forms: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }) =>
    (forms[rules.select(count)] ?? forms.other).split("{count}").join(String(count));
}
