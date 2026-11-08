'use strict';
const { dim } = require('./svg');
const { makeItems, pack } = require('./nesting');
const { CSV_FILES } = require('./output/files');

// ================= nesting =================

// Distributes the parts over sheets and registers the drawing sheets. Returns { sheets18, sheets9, allSheets }.
module.exports = function makeSheetLayout({ cfg, model, addPage, t }) {
  const { SHEET_LENGTH, SHEET_WIDTH, KERF } = cfg;
  const { parts } = model;
  const freeParts = parts
    .filter((p) => p.grain === 'free')
    .map((p) => p.n)
    .join(', ');
  const pairParts = parts
    .filter((p) => p.pairEdge)
    .map((p) => p.n)
    .join(', ');

  const options = { length: SHEET_LENGTH, width: SHEET_WIDTH, kerf: KERF };
  const sheets18 = pack(makeItems(parts, t('material.plywood18'), KERF, t), options),
    sheets9 = pack(makeItems(parts, t('material.plywood9'), KERF, t), options);
  const allSheets = [...sheets18.map((s) => ({ s, mat: '18 mm' })), ...sheets9.map((s) => ({ s, mat: '9 mm' }))];
  const palette = [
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
  allSheets.forEach((sh, si) => {
    const used = sh.s.placed.reduce((a, q) => a + q.area, 0),
      pct = Math.round((used / (SHEET_LENGTH * SHEET_WIDTH)) * 100);
    sh.pct = pct;
    addPage(t('sheetLayout.title', { number: si + 1, count: allSheets.length, material: sh.mat }), '1:1,8', (svg) => {
      const sc = Math.min(0.55, 1360 / SHEET_LENGTH, 700 / SHEET_WIDTH),
        ox = 40,
        oy = 110;
      svg.text(
        ox,
        oy - 40,
        t('sheetLayout.heading', {
          number: si + 1,
          material: sh.mat,
          sheetLength: SHEET_LENGTH,
          sheetWidth: SHEET_WIDTH,
          kerf: KERF,
          percent: pct,
        }),
        { anchor: 'start', size: 16, weight: 'bold', halo: false },
      );
      svg.rect(ox, oy, SHEET_LENGTH * sc, SHEET_WIDTH * sc, { fill: '#f1f1f1', sw: 1.5 });
      sh.s.placed.forEach((q) => {
        const col = palette[(q.n - 1) % palette.length];
        if (q.shapes)
          q.shapes.forEach((poly) =>
            svg.poly(
              poly.map((p) => [ox + (q.x + p[0]) * sc, oy + (q.y + p[1]) * sc]),
              { fill: col, sw: 1.1 },
            ),
          );
        else svg.rect(ox + q.x * sc, oy + q.y * sc, q.pw * sc, q.ph * sc, { fill: col, sw: 1.1 });
        const cx = ox + (q.x + q.pw / 2) * sc,
          cy = oy + (q.y + q.ph / 2) * sc;
        if (q.ph * sc > 34) {
          svg.text(cx, cy - 6, `${q.n} · ${q.name}`, { size: 12 });
          const rotated = q.rot ? t('sheetLayout.rotated') : '';
          svg.text(cx, cy + 12, `${q.pw} × ${q.ph}${rotated}`, { size: 12 });
        } else svg.text(cx, cy + 4, `${q.n} · ${q.pw} × ${q.ph}`, { size: 10 });
      });
      dim(svg, ox, oy + SHEET_WIDTH * sc, ox + SHEET_LENGTH * sc, oy + SHEET_WIDTH * sc, 24, String(SHEET_LENGTH));
      dim(svg, ox + SHEET_LENGTH * sc, oy, ox + SHEET_LENGTH * sc, oy + SHEET_WIDTH * sc, -24, String(SHEET_WIDTH));
      svg.text(ox, oy + SHEET_WIDTH * sc + 70, t('sheetLayout.note.numbers', { file: CSV_FILES.sheetLayout }), {
        anchor: 'start',
        size: 13,
        halo: false,
      });
      svg.text(
        ox,
        oy + SHEET_WIDTH * sc + 92,
        t('sheetLayout.note.grain', { sheetLength: SHEET_LENGTH, freeParts, pairParts }),
        { anchor: 'start', size: 13, halo: false },
      );
      svg.text(ox, oy + SHEET_WIDTH * sc + 114, t('sheetLayout.note.sawOrder', { file: CSV_FILES.sawCuts }), {
        anchor: 'start',
        size: 13,
        halo: false,
      });
    });
  });

  return { sheets18, sheets9, allSheets };
};
