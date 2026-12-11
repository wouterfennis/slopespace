'use strict';
const { escapeXml } = require('../svg');
const { cutListRow } = require('./csv');
const { THICKNESS, THICKNESS_9 } = require('../constants');

const table = (header, rows) =>
  `<table><thead><tr>${header.map((cell) => `<th>${escapeXml(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeXml(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

// The drawing book as a single HTML file (A3 landscape, text and drawing sheets).
function makeHtml({ settings, model, partsList, assembly, nesting, pageSvgs, t }) {
  const { sheetLength, sheetWidth } = settings;
  const { parts } = model;
  const { steps, notes } = assembly;
  const { sheets18, sheets9, allSheets } = nesting;
  return `<!doctype html><html lang="${t.locale}"><head><meta charset="utf-8"><title>${escapeXml(t('book.title'))}</title>
<style>@page{size:A3 landscape;margin:0}body{margin:0;background:#ddd;font-family:Arial,Helvetica,sans-serif;color:#111}
.page{width:420mm;height:297mm;background:#fff;margin:10px auto;box-sizing:border-box;page-break-after:always;overflow:hidden;position:relative}
.page svg{width:100%;height:100%}.txt{padding:16mm}h1{margin:0 0 6mm}h2{margin:8mm 0 3mm;font-size:18px}table{border-collapse:collapse;font-size:13px;width:100%}
th,td{border:1px solid #999;padding:3px 7px;text-align:left}th{background:#eee}ol{font-size:14px;line-height:1.5;padding-left:20px}p,li{font-size:14px}
@media print{body{background:#fff}.page{margin:0}}</style></head><body>
<div class="page txt"><h1>${escapeXml(t('book.cutAndPartsHeading'))}</h1>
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
      sheets18: sheets18.length,
      sheets9: sheets9.length,
      thickness: THICKNESS,
      thinThickness: THICKNESS_9,
      sheetLength,
      sheetWidth,
      utilisation: allSheets
        .map((entry, index) => t('book.sheetPercent', { number: index + 1, percent: entry.percent }))
        .join(', '),
    }),
  )}</p></div>
<div class="page txt"><h1>${escapeXml(t('book.assemblyHeading'))}</h1><ol>${steps.map((step) => `<li>${escapeXml(step)}</li>`).join('')}</ol>
<h2>${escapeXml(t('book.attention'))}</h2><ul>${notes.map((note) => `<li>${escapeXml(note)}</li>`).join('')}</ul></div>
${pageSvgs.map((page) => `<div class="page">${page.svg}</div>`).join('\n')}
</body></html>`;
}

module.exports = { makeHtml };
