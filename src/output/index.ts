import fs from 'node:fs';
import path from 'node:path';
import { Svg } from '../svg.ts';
import { PAGE_WIDTH, PAGE_HEIGHT, frame } from '../page.ts';
import { cutListRows, sheetLayoutRows, sawCutRows, writeCsv } from './csv.ts';
import { weights, weightTable } from './weight.ts';
import { makePartsList } from './parts-list.ts';
import { makeAssembly } from './assembly.ts';
import { makeHtml } from './html.ts';
import { CSV_FILES, bookFile } from './files.ts';
import { sheetCountParams } from './sheet-count.ts';
import type { PageSvg } from './html.ts';
import type { Model, Nesting, Page, Settings, Translator } from '../types.ts';

/** The model, sheet layout and translator of one language run. */
interface Run {
  model: Model;
  nesting: Nesting;
  t: Translator;
}

// File name of a drawing sheet: "03-side-section-profile.svg".
const pageFileName = (pageNumber: number, title: string) =>
  `${String(pageNumber).padStart(2, '0')}-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '')}.svg`;

// Draws all sheets and writes the SVGs, CSVs and the drawing book to outDir.
// csvSource ({ model, nesting, t }) is the English version of the data: the CSV files are always English.
function writeOutput({
  settings,
  model,
  pages,
  nesting,
  outDir,
  verbose,
  quiet,
  t,
  csvSource,
}: Run & {
  settings: Settings;
  pages: Page[];
  outDir: string;
  verbose: boolean;
  quiet: boolean;
  csvSource: Run;
}) {
  const total = pages.length;
  const pageSvgs = pages.map((page, index): PageSvg => {
    const svg = new Svg(PAGE_WIDTH, PAGE_HEIGHT, t.formatNumber);
    page.draw(svg);
    frame(svg, page.title, page.scale, index + 1, total, settings.date, t);
    const fileName = pageFileName(index + 1, page.title);
    fs.writeFileSync(path.join(outDir, fileName), svg.toString());
    return { fileName, svg: svg.toString(), title: page.title };
  });

  const partsList = makePartsList({ settings, model, nesting, t });
  const weight = weights(model);
  const assembly = makeAssembly({ settings, model, weight, t });
  const csvPartsList =
    csvSource.t === t
      ? partsList
      : makePartsList({ settings, model: csvSource.model, nesting: csvSource.nesting, t: csvSource.t });
  writeCsv(outDir, CSV_FILES.cutList, cutListRows(csvSource.model.parts, csvSource.t));
  writeCsv(outDir, CSV_FILES.sheetLayout, sheetLayoutRows(csvSource.nesting.allSheets, csvSource.t));
  writeCsv(outDir, CSV_FILES.sawCuts, sawCutRows(csvSource.nesting.allSheets, csvSource.t));
  writeCsv(outDir, CSV_FILES.partsList, csvPartsList);
  fs.writeFileSync(
    path.join(outDir, bookFile(t)),
    makeHtml({ settings, model, partsList, assembly, weightTable: weightTable(model, settings), nesting, pageSvgs, t }),
  );

  if (!quiet) {
    console.log(t('cli.done', { pages: total, ...sheetCountParams(t, nesting) }));
    console.log(t('cli.open', { file: path.join(outDir, bookFile(t)) }));
  }
  if (verbose) {
    const { cabinet } = model;
    const { roofAngle } = model.geometry;
    console.log(
      'weight lower/upper drawer (kg)',
      weight.lowerDrawerWeight.toFixed(1),
      weight.upperDrawerWeight.toFixed(1),
      'angle',
      roofAngle.toFixed(1),
    );
    console.log(
      'lower drawer',
      JSON.stringify(cabinet.lowerDrawer),
      '\nupper drawer',
      JSON.stringify(cabinet.upperDrawer),
    );
    nesting.allSheets.forEach((entry, index) =>
      console.log(
        'sheet',
        index + 1,
        entry.material,
        `${entry.percent}%`,
        entry.layout.placed.map((placed) => placed.number).join(','),
      ),
    );
    console.log(pageSvgs.map((page) => page.fileName).join('\n'));
  }
}

export { writeOutput };
