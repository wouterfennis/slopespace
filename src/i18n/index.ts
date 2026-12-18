// Translation: createTranslator(locale) -> t(key, params), with t.formatNumber (number format) and t.locale.
// Texts live in the catalogues (nl.ts, en.ts) as 'text with {param}'. Parameters are always named.
import en from './en.ts';
import nl from './nl.ts';
import type { Locale, MessageKey, MessageParams, Translator } from '../types.ts';

const catalogs: Record<Locale, Record<MessageKey, string>> = { en, nl };
const LOCALES = Object.keys(catalogs) as Locale[];
const DEFAULT_LOCALE: Locale = 'en';

// Number with at most 1 decimal; decimal comma for Dutch, decimal point for English.
const formatters: Record<Locale, (n: number) => string> = {
  nl: (n) => (Math.round(n * 10) / 10).toString().replace('.', ','),
  en: (n) => (Math.round(n * 10) / 10).toString(),
};

// Own properties only: 'constructor' or 'toString' are not languages.
const isLocale = (value: string): value is Locale => Object.hasOwn(catalogs, value);

// locale is a string: it comes from the command line, a cookie or the browser, and is checked here.
function createTranslator(locale: string = DEFAULT_LOCALE): Translator {
  if (!isLocale(locale)) {
    throw new Error(`Unknown language "${locale}"; supported: ${LOCALES.join(', ')}`);
  }
  const catalog = catalogs[locale];
  const t = (key: MessageKey, params: MessageParams = {}): string => {
    const text = catalog[key];
    if (text === undefined) {
      throw new Error(`Missing translation key "${key}" for language "${locale}"`);
    }
    return text.replace(/\{(\w+)\}/g, (_, name: string) => {
      if (!(name in params)) {
        throw new Error(`Missing parameter "${name}" for translation key "${key}"`);
      }
      return String(params[name]);
    });
  };
  // Text for a count: the singular key for exactly 1, otherwise the plural key; the count is passed as {count}.
  t.plural = (count: number, singularKey: MessageKey, pluralKey: MessageKey, params: MessageParams = {}) =>
    t(count === 1 ? singularKey : pluralKey, { ...params, count });
  t.formatNumber = formatters[locale];
  t.locale = locale;
  return t;
}

export { createTranslator, LOCALES, DEFAULT_LOCALE, catalogs };
