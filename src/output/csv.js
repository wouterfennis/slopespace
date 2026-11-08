'use strict';
const fs = require('fs');
const path = require('path');
const { sawCuts } = require('../nesting');

// Rows -> CSV text (semicolon, BOM for Excel, quotes where needed).
const csv = (rows) =>
  '\uFEFF' +
  rows
    .map((r) =>
      r
        .map((c) => {
          const t = String(c);
          return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
        })
        .join(';'),
    )
    .join('\r\n') +
  '\r\n';

const grainText = (p) => (p.grain === 'free' ? 'vrij' : 'langs lengte');

const cutListRows = (parts) => [
  ['Nr', 'Onderdeel', 'Aantal', 'Lengte (mm)', 'Breedte (mm)', 'Dikte (mm)', 'Materiaal', 'Nerf', 'Opmerking'],
  ...parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, grainText(p), p.note]),
];

const sheetLayoutRows = (allSheets) => {
  const rows = [
    ['Plaat', 'Dikte', 'Onderdeel nr', 'Onderdeel', 'x (mm)', 'y (mm)', 'Lengte x (mm)', 'Breedte y (mm)', 'Gedraaid'],
  ];
  allSheets.forEach((sh, si) =>
    [...sh.s.placed]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .forEach((q) => rows.push([si + 1, sh.mat, q.n, q.name, q.x, q.y, q.pw, q.ph, q.rot ? 'ja' : 'nee'])),
  );
  return rows;
};

// Saw cuts per sheet in an executable order. 'dwars' = across the width of the sheet (at x), 'langs' = along the length (at y).
const sawCutRows = (allSheets) => {
  const rows = [['Plaat', 'Dikte', 'Volgorde', 'Snede', 'Positie (mm)', 'Van (mm)', 'Tot (mm)']];
  allSheets.forEach((sh, si) =>
    sawCuts(sh.s).forEach((c, i) =>
      rows.push([si + 1, sh.mat, i + 1, c.dir === 'x' ? 'dwars (op x)' : 'langs (op y)', c.pos, c.from, c.to]),
    ),
  );
  return rows;
};

const writeCsv = (map, name, rows) => fs.writeFileSync(path.join(map, name), csv(rows));

module.exports = { csv, cutListRows, sheetLayoutRows, sawCutRows, writeCsv, grainText };
