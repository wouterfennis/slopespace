'use strict';
const { esc } = require('../svg');
const { grainText } = require('./csv');

const tbl = (head, rows) =>
  `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

// The drawing book as a single HTML file (A3 landscape, text and drawing sheets).
function makeHtml({ cfg, model, partsList: hw, assembly, nesting, pageSvgs, t }) {
  const { SHEET_LENGTH, SHEET_WIDTH } = cfg;
  const { parts } = model;
  const { steps, notes } = assembly;
  const { sheets18, sheets9, allSheets } = nesting;
  const n18 = sheets18.length,
    n9 = sheets9.length;
  return `<!doctype html><html lang="${t.locale}"><head><meta charset="utf-8"><title>${esc(t('book.title'))}</title>
<style>@page{size:A3 landscape;margin:0}body{margin:0;background:#ddd;font-family:Arial,Helvetica,sans-serif;color:#111}
.page{width:420mm;height:297mm;background:#fff;margin:10px auto;box-sizing:border-box;page-break-after:always;overflow:hidden;position:relative}
.page svg{width:100%;height:100%}.txt{padding:16mm}h1{margin:0 0 6mm}h2{margin:8mm 0 3mm;font-size:18px}table{border-collapse:collapse;font-size:13px;width:100%}
th,td{border:1px solid #999;padding:3px 7px;text-align:left}th{background:#eee}ol{font-size:14px;line-height:1.5;padding-left:20px}p,li{font-size:14px}
@media print{body{background:#fff}.page{margin:0}}</style></head><body>
<div class="page txt"><h1>${esc(t('book.cutAndPartsHeading'))}</h1>
<h2>${esc(t('book.cutList'))}</h2>${tbl(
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
    parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, grainText(p, t), p.note]),
  )}
<h2>${esc(t('book.hardware'))}</h2>${tbl(hw[0], hw.slice(1))}
<h2>${esc(t('book.sheetUsage'))}</h2><p>${esc(
    t('book.sheetUsageText', {
      sheets18: n18,
      sheets9: n9,
      sheetLength: SHEET_LENGTH,
      sheetWidth: SHEET_WIDTH,
      utilisation: allSheets.map((s, i) => t('book.sheetPercent', { number: i + 1, percent: s.pct })).join(', '),
    }),
  )}</p></div>
<div class="page txt"><h1>${esc(t('book.assemblyHeading'))}</h1><ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
<h2>${esc(t('book.attention'))}</h2><ul>${notes.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
${pageSvgs.map((p) => `<div class="page">${p.svg}</div>`).join('\n')}
</body></html>`;
}

module.exports = { makeHtml };
