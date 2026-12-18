import fs from 'node:fs';
import path from 'node:path';
import { sawCuts } from '../nesting.ts';
import type { Part, SheetEntry, Translator } from '../types.ts';

type Cell = string | number;
/** A row of a CSV file or a table in the book. */
type Row = Cell[];

// Rows -> CSV text (comma separated, BOM for Excel, quotes where needed).
const csv = (rows: Row[]) =>
  `\uFEFF${rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell);
          return /[,"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
        })
        .join(','),
    )
    .join('\r\n')}\r\n`;

const grainText = (part: Part, t: Translator) => (part.grain === 'free' ? t('csv.grain.free') : t('csv.grain.length'));

// One row of the cut list (also used for the table in the drawing book).
const cutListRow = (part: Part, t: Translator): Row => [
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

const cutListRows = (parts: Part[], t: Translator): Row[] => [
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

const sheetLayoutRows = (allSheets: SheetEntry[], t: Translator) => {
  const rows: Row[] = [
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
const sawCutRows = (allSheets: SheetEntry[], t: Translator) => {
  const rows: Row[] = [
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

const writeCsv = (outDir: string, name: string, rows: Row[]) => fs.writeFileSync(path.join(outDir, name), csv(rows));

export type { Cell, Row };
export { csv, cutListRow, cutListRows, sheetLayoutRows, sawCutRows, writeCsv, grainText };
