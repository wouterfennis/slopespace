import { escapeXml } from '../svg.ts';
import { cutListRow } from './csv.ts';
import { sheetCountParams } from './sheet-count.ts';
import { DENSITY, ASSUMED_CONTENTS_KG } from '../constants.ts';
import { printMark } from '../logo.ts';
import type { Assembly } from './assembly.ts';
import type { Row } from './csv.ts';
import type { WeightTable } from './weight.ts';
import type { Model, Nesting, Settings, Translator } from '../types.ts';

/** A drawn sheet, ready for the book. */
interface PageSvg {
  fileName: string;
  svg: string;
  title: string;
}

const tableCell = (cell: Row[number], tag: 'th' | 'td') => `<${tag}>${escapeXml(cell)}</${tag}>`;
const tableRow = (cells: Row, tag: 'th' | 'td') => {
  const content = cells.map((cell) => tableCell(cell, tag)).join('');
  return `<tr>${content}</tr>`;
};
const table = (header: Row, rows: Row[]) => {
  const body = rows.map((row) => tableRow(row, 'td')).join('');
  return `<table><thead>${tableRow(header, 'th')}</thead><tbody>${body}</tbody></table>`;
};

// The logo in the top right corner of a text page; number keeps the mask id unique in the book.
const pageLogo = (t: Translator, number: number) =>
  printMark({ size: 60, maskId: `book-logo-handles-${number}`, label: escapeXml(t('site.title')), className: 'logo' });

// Text page with the weight per plywood type and thickness, and per drawer the empty weight and the load left over.
function weightPage({
  weightTable,
  sheetLength,
  sheetWidth,
  t,
}: {
  weightTable: WeightTable;
  sheetLength: number;
  sheetWidth: number;
  t: Translator;
}) {
  const { formatNumber } = t;
  const { thicknesses, slideLoad, rows } = weightTable;
  // DENSITY is the density of the first plywood type, so it is always in the table.
  const bookType = rows.find((row) => row.density === DENSITY)!;
  return `<div class="page txt">${pageLogo(t, 3)}<h1>${escapeXml(t('book.weightHeading'))}</h1>
<h2>${escapeXml(t('book.plywoodWeights'))}</h2>${table(
    [
      t('book.col.plywoodType'),
      t('book.col.density'),
      ...thicknesses.map((thickness) => t('book.col.perSquareMetre', { thickness })),
      ...thicknesses.map((thickness) => t('book.col.perSheet', { thickness })),
    ],
    rows.map((row) => [
      t(row.key),
      row.density,
      ...row.perSquareMetre.map(formatNumber),
      ...row.perSheet.map(formatNumber),
    ]),
  )}<p>${escapeXml(t('book.sheetSize', { sheetLength, sheetWidth }))}</p>
<h2>${escapeXml(t('book.drawerWeights'))}</h2><p>${escapeXml(
    t('book.drawerWeightsText', {
      slideLoad,
      contentsLow: ASSUMED_CONTENTS_KG[0],
      contentsHigh: ASSUMED_CONTENTS_KG[1],
    }),
  )}</p>${table(
    [
      t('book.col.plywoodType'),
      t('book.col.lowerEmpty'),
      t('book.col.lowerRemaining'),
      t('book.col.upperEmpty'),
      t('book.col.upperRemaining'),
    ],
    rows.map((row) => [
      t(row.key),
      formatNumber(row.lowerDrawerWeight),
      formatNumber(row.lowerRemaining),
      formatNumber(row.upperDrawerWeight),
      formatNumber(row.upperRemaining),
    ]),
  )}<p>${escapeXml(t('book.weightSource', { density: DENSITY, plywoodType: t(bookType.key) }))}</p></div>`;
}

// The drawing book as a single HTML file (A3 landscape, text and drawing sheets).
function makeHtml({
  settings,
  model,
  partsList,
  assembly,
  weightTable,
  nesting,
  pageSvgs,
  t,
}: {
  settings: Settings;
  model: Model;
  partsList: Row[];
  assembly: Assembly;
  weightTable: WeightTable;
  nesting: Nesting;
  pageSvgs: PageSvg[];
  t: Translator;
}) {
  const { sheetLength, sheetWidth } = settings;
  const { parts } = model;
  const { steps, notes } = assembly;
  const { allSheets } = nesting;
  return `<!doctype html><html lang="${t.locale}"><head><meta charset="utf-8"><title>${escapeXml(t('book.title'))}</title>
<style>@page{size:A3 landscape;margin:0}body{margin:0;background:#ddd;font-family:Arial,Helvetica,sans-serif;color:#111}
.page{width:420mm;height:297mm;background:#fff;margin:10px auto;box-sizing:border-box;page-break-after:always;overflow:hidden;position:relative}
.page>svg{width:100%;height:100%}.page .logo{position:absolute;top:10mm;right:12mm;width:16mm;height:16mm}.txt{padding:16mm}h1{margin:0 0 6mm}h2{margin:8mm 0 3mm;font-size:18px}table{border-collapse:collapse;font-size:13px;width:100%}
p.disclaimer{margin:0 0 4mm;font-style:italic;color:#444}th,td{border:1px solid #999;padding:3px 7px;text-align:left}th{background:#eee}ol{font-size:14px;line-height:1.5;padding-left:20px}p,li{font-size:14px}
@media print{body{background:#fff}.page{margin:0}}</style></head><body>
<div class="page txt">${pageLogo(t, 1)}<h1>${escapeXml(t('book.cutAndPartsHeading'))}</h1>
<p class="disclaimer">${escapeXml(t('site.disclaimer'))}</p>
<h2>${escapeXml(t('book.cutList'))}</h2>${table(
    [
      t('csv.col.no'),
      t('csv.col.part'),
      t('csv.col.quantity'),
      t('book.col.length'),
      t('book.col.width'),
      t('book.col.thickness'),
      t('csv.col.material'),
      t('csv.col.grain'),
      t('csv.col.remark'),
    ],
    parts.map((part) => cutListRow(part, t)),
  )}
<h2>${escapeXml(t('book.hardware'))}</h2>${table(partsList[0], partsList.slice(1))}
<h2>${escapeXml(t('book.sheetUsage'))}</h2><p>${escapeXml(
    t('book.sheetUsageText', {
      ...sheetCountParams(t, nesting),
      sheetLength,
      sheetWidth,
      utilisation: allSheets
        .map((entry, index) => t('book.sheetPercent', { number: index + 1, percent: entry.percent }))
        .join(', '),
    }),
  )}</p></div>
<div class="page txt">${pageLogo(t, 2)}<h1>${escapeXml(t('book.assemblyHeading'))}</h1><ol>${steps.map((step) => `<li>${escapeXml(step)}</li>`).join('')}</ol>
<h2>${escapeXml(t('book.attention'))}</h2><ul>${notes.map((note) => `<li>${escapeXml(note)}</li>`).join('')}</ul></div>
${weightPage({ weightTable, sheetLength, sheetWidth, t })}
${pageSvgs.map((page) => `<div class="page">${page.svg}</div>`).join('\n')}
</body></html>`;
}

export type { PageSvg };
export { makeHtml };
