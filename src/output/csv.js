'use strict';
const fs = require('fs');
const path = require('path');
const { sawCuts } = require('../nesting');

// Rows -> CSV text (comma separated, BOM for Excel, quotes where needed).
const csv = (rows) =>
  '\uFEFF' +
  rows
    .map((r) =>
      r
        .map((c) => {
          const t = String(c);
          return /[,"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
        })
        .join(','),
    )
    .join('\r\n') +
  '\r\n';

const grainText = (p, t) => (p.grain === 'free' ? t('csv.grain.free') : t('csv.grain.length'));

const cutListRows = (parts, t) => [
  [
    t('csv.col.no'),
    t('csv.col.part'),
    t('csv.col.quantity'),
    t('csv.col.lengthMm'),
    t('csv.col.widthMm'),
    t('csv.col.thicknessMm'),
    t('csv.col.material'),
    t('csv.col.grain'),
    t('csv.col.remark'),
  ],
  ...parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, grainText(p, t), p.note]),
];

const sheetLayoutRows = (allSheets, t) => {
  const rows = [
    [
      t('csv.col.sheet'),
      t('csv.col.thickness'),
      t('csv.col.partNo'),
      t('csv.col.part'),
      'x (mm)',
      'y (mm)',
      t('csv.col.lengthXMm'),
      t('csv.col.widthYMm'),
      t('csv.col.rotated'),
    ],
  ];
  allSheets.forEach((sh, si) =>
    [...sh.s.placed]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .forEach((q) =>
        rows.push([si + 1, sh.mat, q.n, q.name, q.x, q.y, q.pw, q.ph, q.rot ? t('csv.yes') : t('csv.no')]),
      ),
  );
  return rows;
};

// Saw cuts per sheet in an executable order. 'dwars' = across the width of the sheet (at x), 'langs' = along the length (at y).
const sawCutRows = (allSheets, t) => {
  const rows = [
    [
      t('csv.col.sheet'),
      t('csv.col.thickness'),
      t('csv.col.order'),
      t('csv.col.cut'),
      t('csv.col.positionMm'),
      t('csv.col.fromMm'),
      t('csv.col.toMm'),
    ],
  ];
  allSheets.forEach((sh, si) =>
    sawCuts(sh.s).forEach((c, i) =>
      rows.push([si + 1, sh.mat, i + 1, c.dir === 'x' ? t('csv.cut.across') : t('csv.cut.along'), c.pos, c.from, c.to]),
    ),
  );
  return rows;
};

const writeCsv = (map, name, rows) => fs.writeFileSync(path.join(map, name), csv(rows));

module.exports = { csv, cutListRows, sheetLayoutRows, sawCutRows, writeCsv, grainText };
