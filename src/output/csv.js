'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { sawCuts } = require('../nesting');

// Rows -> CSV text (comma separated, BOM for Excel, quotes where needed).
const csv = (rows) =>
  '\uFEFF' +
  rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell);
          return /[,"\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
        })
        .join(','),
    )
    .join('\r\n') +
  '\r\n';

const grainText = (part, t) => (part.grain === 'free' ? t('csv.grain.free') : t('csv.grain.length'));

// One row of the cut list (also used for the table in the drawing book).
const cutListRow = (part, t) => [
  part.number,
  part.name,
  part.quantity,
  part.length,
  part.width,
  part.thickness,
  part.material,
  grainText(part, t),
  part.note,
];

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
  ...parts.map((part) => cutListRow(part, t)),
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
  allSheets.forEach((entry, index) =>
    [...entry.layout.placed]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .forEach((placed) =>
        rows.push([
          index + 1,
          entry.material,
          placed.number,
          placed.name,
          placed.x,
          placed.y,
          placed.placedWidth,
          placed.placedHeight,
          placed.rotated ? t('csv.yes') : t('csv.no'),
        ]),
      ),
  );
  return rows;
};

// Saw cuts per sheet in an executable order. Direction 'x' = across the width of the sheet (at x),
// 'y' = along the length (at y).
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
  allSheets.forEach((entry, index) =>
    sawCuts(entry.layout).forEach((cut, order) =>
      rows.push([
        index + 1,
        entry.material,
        order + 1,
        cut.direction === 'x' ? t('csv.cut.across') : t('csv.cut.along'),
        cut.position,
        cut.from,
        cut.to,
      ]),
    ),
  );
  return rows;
};

const writeCsv = (outDir, name, rows) => fs.writeFileSync(path.join(outDir, name), csv(rows));

module.exports = { csv, cutListRow, cutListRows, sheetLayoutRows, sawCutRows, writeCsv, grainText };
