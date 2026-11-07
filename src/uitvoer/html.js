'use strict';
const { esc } = require('../svg');
const { nerfTekst } = require('./csv');

const tbl = (head, rows) =>
  `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

// Het tekeningenboek als één HTML-bestand (A3 liggend, tekst- en tekeningbladen).
function maakHtml({ cfg, model, stuklijst: hw, montage, nesting, pageSvgs }) {
  const { PLAAT_LENGTE, PLAAT_BREEDTE } = cfg;
  const { parts } = model;
  const { steps, notes } = montage;
  const { sheets18, sheets9, allSheets } = nesting;
  const n18 = sheets18.length,
    n9 = sheets9.length;
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Ladeblok knieschot — werktekeningen</title>
<style>@page{size:A3 landscape;margin:0}body{margin:0;background:#ddd;font-family:Arial,Helvetica,sans-serif;color:#111}
.page{width:420mm;height:297mm;background:#fff;margin:10px auto;box-sizing:border-box;page-break-after:always;overflow:hidden;position:relative}
.page svg{width:100%;height:100%}.txt{padding:16mm}h1{margin:0 0 6mm}h2{margin:8mm 0 3mm;font-size:18px}table{border-collapse:collapse;font-size:13px;width:100%}
th,td{border:1px solid #999;padding:3px 7px;text-align:left}th{background:#eee}ol{font-size:14px;line-height:1.5;padding-left:20px}p,li{font-size:14px}
@media print{body{background:#fff}.page{margin:0}}</style></head><body>
<div class="page txt"><h1>Ladeblok knieschot — zaaglijst en stuklijst</h1>
<h2>Zaaglijst</h2>${tbl(
    ['Nr', 'Onderdeel', 'Aantal', 'Lengte', 'Breedte', 'Dikte', 'Materiaal', 'Nerf', 'Opmerking'],
    parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, nerfTekst(p), p.note]),
  )}
<h2>Beslag en materiaal</h2>${tbl(hw[0], hw.slice(1))}
<h2>Plaatverbruik</h2><p>${n18} platen 18 mm en ${n9} platen 9 mm (${PLAAT_LENGTE} × ${PLAAT_BREEDTE}). Benutting: ${allSheets.map((s, i) => `plaat ${i + 1}: ${s.pct}%`).join(', ')}.</p></div>
<div class="page txt"><h1>Montagevolgorde</h1><ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
<h2>Let op</h2><ul>${notes.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
${pageSvgs.map((p) => `<div class="page">${p.svg}</div>`).join('\n')}
</body></html>`;
}

module.exports = { maakHtml };
