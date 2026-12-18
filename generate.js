// Usage: node generate.js [dimensions.json] [outdir] [--lang nl|en] [--pdf] [--verbose]
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, makeSettings } from './src/config.js';
import { buildModel } from './src/model/index.js';
import { makeRegister } from './src/page.js';
import sheetLayout from './src/sheet-layout.js';
import { writeOutput } from './src/output/index.js';
import { createTranslator } from './src/i18n/index.js';
import { renderPdf } from './src/output/pdf.js';
import { bookFile, pdfFileName } from './src/output/files.js';
import drawOverview from './src/pages/overview.js';
import drawCheckPage from './src/pages/check.js';
import drawViews from './src/pages/views.js';
import drawSection from './src/pages/section.js';
import drawExplodedCabinet from './src/pages/exploded-cabinet.js';
import drawExplodedDrawers from './src/pages/exploded-drawers.js';
import drawPartsPages from './src/pages/parts.js';

// Language of the generated output when --lang is not given.
const DEFAULT_LOCALE = 'en';

// The order of the sheets is the order in this list (followed by the sheet layouts).
const pageModules = [
  drawOverview,
  drawCheckPage,
  drawViews,
  drawSection,
  drawExplodedCabinet,
  drawExplodedDrawers,
  drawPartsPages,
];

// Generates all sheets and files. Throws an Error for unusable dimensions.
// Model, drawing sheets and sheet layout for one language.
function buildAll(settings, t) {
  const model = buildModel(settings, t);
  const register = makeRegister();
  const context = { settings, model, addPage: register.addPage, t };
  pageModules.forEach((pageModule) => pageModule(context));
  const nesting = sheetLayout(context);
  return { model, pages: register.pages, nesting, t };
}

// quiet: no progress messages on the console (used by the website).
function generate({ configFile, outDir, verbose = false, quiet = false, locale = DEFAULT_LOCALE }) {
  const t = createTranslator(locale);
  const settings = makeSettings(loadConfig(configFile, t));
  const main = buildAll(settings, t);
  // The CSV files are always English: use a second, English run when another language is selected.
  const csvSource = locale === 'en' ? main : buildAll(settings, createTranslator('en'));
  fs.mkdirSync(outDir, { recursive: true });
  writeOutput({
    settings,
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
  let verbose = false;
  let pdf = false;
  let lang;
  for (let i = 0; i < argv.length; i++) {
    const argument = argv[i];
    if (argument === '--verbose') {
      verbose = true;
    } else if (argument === '--pdf') {
      pdf = true;
    } else if (argument === '--lang') {
      lang = argv[++i];
    } else if (argument.startsWith('--lang=')) {
      lang = argument.slice('--lang='.length);
    } else if (!argument.startsWith('--')) {
      args.push(argument);
    }
  }
  return { args, lang, pdf, verbose };
}

async function main(argv) {
  const { args, lang, pdf, verbose } = parseArgs(argv);
  let t;
  try {
    t = createTranslator(lang || DEFAULT_LOCALE);
    const outDir = args[1] || path.join(import.meta.dirname, 'out');
    generate({
      configFile: args[0] || path.join(import.meta.dirname, 'dimensions.json'),
      outDir,
      verbose,
      locale: t.locale,
    });
    if (pdf) {
      const pdfFile = path.join(outDir, pdfFileName(t));
      await renderPdf({ htmlFile: path.join(outDir, bookFile(t)), pdfFile, t });
      console.log(t('cli.pdf', { file: pdfFile }));
    }
  } catch (error) {
    // Errors about the dimensions are meant for the user: no stack trace.
    console.error(t ? t('cli.error', { message: error.message }) : `Error: ${error.message}`);
    if (process.env.DEBUG) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// main handles its own errors and exits with status 1.
if (import.meta.main) {
  void main(process.argv.slice(2));
}

export { generate };
