'use strict';
const { dimension } = require('./svg');
const { makeItems, checkItemsFit, pack } = require('./nesting');
const { CSV_FILES } = require('./output/files');
const { THICKNESS, THICKNESS_9 } = require('./constants');

// Fill colours of the parts on the sheet layout, by part number.
const PALETTE = [
  '#e9b8b8',
  '#f2d2a0',
  '#f0e29a',
  '#c8e3a8',
  '#a9dcc4',
  '#a8d6ea',
  '#b9c3ef',
  '#d4b7ec',
  '#efb6d9',
  '#d0d0d0',
  '#f5c9a6',
  '#bfe0e0',
  '#e0cfa8',
  '#c9d9a0',
  '#e3b8c8',
  '#b8c8e3',
];

// Distributes the parts over sheets and registers the drawing sheets. Returns { sheets18, sheets9, allSheets }.
module.exports = function makeSheetLayout({ settings, model, addPage, t }) {
  const { sheetLength, sheetWidth, kerf } = settings;
  const { parts } = model;
  const freeParts = parts
    .filter((part) => part.grain === 'free')
    .map((part) => part.number)
    .join(', ');
  const pairParts = parts
    .filter((part) => part.pairEdge)
    .map((part) => part.number)
    .join(', ');

  const sheet = { length: sheetLength, width: sheetWidth, kerf };
  const itemsFor = (thickness) => {
    const items = makeItems(parts, thickness, kerf, t);
    checkItemsFit(items, sheet, t);
    return items;
  };
  const sheets18 = pack(itemsFor(THICKNESS), sheet),
    sheets9 = pack(itemsFor(THICKNESS_9), sheet);
  const allSheets = [
    ...sheets18.map((layout) => ({ layout, material: `${THICKNESS} mm` })),
    ...sheets9.map((layout) => ({ layout, material: `${THICKNESS_9} mm` })),
  ];
  allSheets.forEach((entry, index) => {
    const usedArea = entry.layout.placed.reduce((sum, placed) => sum + placed.area, 0);
    entry.percent = Math.round((usedArea / (sheetLength * sheetWidth)) * 100);
    addPage(
      t('sheetLayout.title', { number: index + 1, count: allSheets.length, material: entry.material }),
      '1:1,8',
      (svg) => drawSheet(svg, entry, index),
    );
  });

  function drawSheet(svg, entry, index) {
    const scale = Math.min(0.55, 1360 / sheetLength, 700 / sheetWidth),
      originX = 40,
      originY = 110;
    const sheetBottom = originY + sheetWidth * scale;
    svg.text(
      originX,
      originY - 40,
      t('sheetLayout.heading', {
        number: index + 1,
        material: entry.material,
        sheetLength,
        sheetWidth,
        kerf,
        percent: entry.percent,
      }),
      { anchor: 'start', size: 16, weight: 'bold', halo: false },
    );
    svg.rect(originX, originY, sheetLength * scale, sheetWidth * scale, { fill: '#f1f1f1', strokeWidth: 1.5 });
    entry.layout.placed.forEach((placed) => {
      const color = PALETTE[(placed.number - 1) % PALETTE.length];
      if (placed.shapes)
        placed.shapes.forEach((shape) =>
          svg.polygon(
            shape.map((point) => [originX + (placed.x + point[0]) * scale, originY + (placed.y + point[1]) * scale]),
            { fill: color, strokeWidth: 1.1 },
          ),
        );
      else
        svg.rect(
          originX + placed.x * scale,
          originY + placed.y * scale,
          placed.placedWidth * scale,
          placed.placedHeight * scale,
          { fill: color, strokeWidth: 1.1 },
        );
      const centreX = originX + (placed.x + placed.placedWidth / 2) * scale,
        centreY = originY + (placed.y + placed.placedHeight / 2) * scale;
      if (placed.placedHeight * scale > 34) {
        svg.text(centreX, centreY - 6, `${placed.number} · ${placed.name}`, { size: 12 });
        const rotated = placed.rotated ? t('sheetLayout.rotated') : '';
        svg.text(centreX, centreY + 12, `${placed.placedWidth} × ${placed.placedHeight}${rotated}`, { size: 12 });
      } else
        svg.text(centreX, centreY + 4, `${placed.number} · ${placed.placedWidth} × ${placed.placedHeight}`, {
          size: 10,
        });
    });
    const sheetRight = originX + sheetLength * scale;
    dimension(svg, originX, sheetBottom, sheetRight, sheetBottom, 24, String(sheetLength));
    dimension(svg, sheetRight, originY, sheetRight, sheetBottom, -24, String(sheetWidth));
    const note = (offset, text) =>
      svg.text(originX, sheetBottom + offset, text, { anchor: 'start', size: 13, halo: false });
    note(70, t('sheetLayout.note.numbers', { file: CSV_FILES.sheetLayout }));
    note(92, t('sheetLayout.note.grain', { sheetLength, freeParts, pairParts }));
    note(114, t('sheetLayout.note.sawOrder', { file: CSV_FILES.sawCuts }));
  }

  return { sheets18, sheets9, allSheets };
};
