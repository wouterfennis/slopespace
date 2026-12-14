'use strict';
// Translation: createTranslator(locale) -> t(key, params), with t.formatNumber (number format) and t.locale.
// Texts live in the catalogues (nl.js, en.js) as 'text with {param}'. Parameters are always named.
const catalogs = { en: require('./en'), nl: require('./nl') };
const LOCALES = Object.keys(catalogs);
const DEFAULT_LOCALE = 'en';

// Number with at most 1 decimal; decimal comma for Dutch, decimal point for English.
const formatters = {
  nl: (n) => (Math.round(n * 10) / 10).toString().replace('.', ','),
  en: (n) => (Math.round(n * 10) / 10).toString(),
};

function createTranslator(locale = DEFAULT_LOCALE) {
  const catalog = catalogs[locale];
  if (!catalog) {
    throw new Error(`Unknown language "${locale}"; supported: ${LOCALES.join(', ')}`);
  }
  const t = (key, params = {}) => {
    const text = catalog[key];
    if (text === undefined) {
      throw new Error(`Missing translation key "${key}" for language "${locale}"`);
    }
    return text.replace(/\{(\w+)\}/g, (_, name) => {
      if (!(name in params)) {
        throw new Error(`Missing parameter "${name}" for translation key "${key}"`);
      }
      return String(params[name]);
    });
  };
  // Text for a count: the singular key for exactly 1, otherwise the plural key; the count is passed as {count}.
  t.plural = (count, singularKey, pluralKey, params = {}) =>
    t(count === 1 ? singularKey : pluralKey, { ...params, count });
  t.formatNumber = formatters[locale];
  t.locale = locale;
  return t;
}

module.exports = { createTranslator, LOCALES, DEFAULT_LOCALE, catalogs };
