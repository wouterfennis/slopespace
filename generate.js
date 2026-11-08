'use strict';
// Usage: node generate.js [dimensions.json] [outdir] [--lang nl|en] [--verbose]
const fs = require('fs');
const path = require('path');
const { loadConfig, makeCfg } = require('./src/config');
const { buildModel } = require('./src/model');
const { makeRegister } = require('./src/page');
const sheetLayout = require('./src/sheet-layout');
const { writeOutput } = require('./src/output');
const { createTranslator } = require('./src/i18n');

// Language of the generated output when --lang is not given.
const DEFAULT_LOCALE = 'en';

// The order of the sheets is the order in this list (followed by the sheet layouts).
const pageModules = [
  require('./src/pages/overview'),
  require('./src/pages/views'),
  require('./src/pages/section'),
  require('./src/pages/exploded-cabinet'),
  require('./src/pages/exploded-drawers'),
  require('./src/pages/parts'),
];

// Generates all sheets and files. Throws an Error for unusable dimensions.
// Model, drawing sheets and sheet layout for one language.
function buildAll(cfg, t) {
  const model = buildModel(cfg, t);
  const register = makeRegister();
  const ctx = { cfg, model, addPage: register.addPage, t };
  pageModules.forEach((pageModule) => pageModule(ctx));
  const nesting = sheetLayout(ctx);
  return { model, pages: register.pages, nesting, t };
}

// quiet: no progress messages on the console (used by the website).
function generate({ configFile, outDir, verbose = false, quiet = false, locale = DEFAULT_LOCALE }) {
  const t = createTranslator(locale);
  const cfg = makeCfg(loadConfig(configFile, t));
  const main = buildAll(cfg, t);
  // The CSV files are always English: use a second, English run when another language is selected.
  const csvSource = locale === 'en' ? main : buildAll(cfg, createTranslator('en'));
  fs.mkdirSync(outDir, { recursive: true });
  writeOutput({
    cfg,
    model: main.model,
    pages: main.pages,
    nesting: main.nesting,
    outDir,
    verbose,
    quiet,
    t,
    csvSource,
  });
}

// Splits the command line into positional arguments and options.
function parseArgs(argv) {
  const args = [];
  let verbose = false,
    lang;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--verbose') verbose = true;
    else if (a === '--lang') lang = argv[++i];
    else if (a.startsWith('--lang=')) lang = a.slice('--lang='.length);
    else if (!a.startsWith('--')) args.push(a);
  }
  return { args, lang, verbose };
}

function main(argv) {
  const { args, lang, verbose } = parseArgs(argv);
  let t;
  try {
    t = createTranslator(lang || DEFAULT_LOCALE);
    generate({
      configFile: args[0] || path.join(__dirname, 'dimensions.json'),
      outDir: args[1] || path.join(__dirname, 'out'),
      verbose,
      locale: t.locale,
    });
  } catch (e) {
    // Errors about the dimensions are meant for the user: no stack trace.
    console.error(t ? t('cli.error', { message: e.message }) : 'Error: ' + e.message);
    if (process.env.DEBUG) console.error(e.stack);
    process.exit(1);
  }
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { generate };
