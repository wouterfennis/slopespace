// Usage: node generate.ts [dimensions.json] [outdir] [--lang nl|en] [--pdf] [--verbose]
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, makeSettings } from './src/config.ts';
import { buildModel } from './src/model/index.ts';
import { makeRegister } from './src/page.ts';
import sheetLayout from './src/sheet-layout.ts';
import { writeOutput } from './src/output/index.ts';
import { createTranslator } from './src/i18n/index.ts';
import { renderPdf } from './src/output/pdf.ts';
import { bookFile, pdfFileName } from './src/output/files.ts';
import drawOverview from './src/pages/overview.ts';
import drawCheckPage from './src/pages/check.ts';
import drawViews from './src/pages/views.ts';
import drawSection from './src/pages/section.ts';
import drawExplodedCabinet from './src/pages/exploded-cabinet.ts';
import drawExplodedDrawers from './src/pages/exploded-drawers.ts';
import drawPartsPages from './src/pages/parts.ts';
import type { Settings, Translator } from './src/types.ts';

interface GenerateOptions {
  configFile: string;
  outDir: string;
  verbose?: boolean;
  /** No progress messages on the console (used by the website). */
  quiet?: boolean;
  /** Checked by createTranslator: it comes from the command line or the website. */
  locale?: string;
}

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
function buildAll(settings: Settings, t: Translator) {
  const model = buildModel(settings, t);
  const register = makeRegister();
  const context = { settings, model, addPage: register.addPage, t };
  pageModules.forEach((pageModule) => pageModule(context));
  const nesting = sheetLayout(context);
  return { model, pages: register.pages, nesting, t };
}

// quiet: no progress messages on the console (used by the website).
function generate({
  configFile,
  outDir,
  verbose = false,
  quiet = false,
  locale = DEFAULT_LOCALE,
}: GenerateOptions): void {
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
function parseArgs(argv: string[]) {
  const args: string[] = [];
  let verbose = false;
  let pdf = false;
  let lang: string | undefined;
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

async function main(argv: string[]) {
  const { args, lang, pdf, verbose } = parseArgs(argv);
  let t: Translator | undefined;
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
  } catch (error_) {
    const error = error_ as Error;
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
  await main(process.argv.slice(2));
}

export { generate };
