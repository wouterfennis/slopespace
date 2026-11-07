'use strict';
const { DIKTE, DIKTE_9, kast } = require('../model');
const { fitIso, rectYZ, explode, legend } = require('../svg');
const { addPage, COL } = require('../pagina');

// ================= PAGE 5/6: explosie lade =================
function drawerExplode(svg, d, nums) {
  const I = fitIso(
    [
      [-250, -470, -280],
      [kast.boxW + 250, d.D + 200, d.tot + 20],
    ],
    60,
    150,
    880,
    800,
  );
  const bw = kast.boxW,
    bd = d.D;
  const sideP = [
    [0, DIKTE_9],
    [bd, DIKTE_9],
    [bd, DIKTE_9 + d.hb],
    [d.u1, DIKTE_9 + d.Hf],
    [0, DIKTE_9 + d.Hf],
  ];
  const fr = d === kast.low ? kast.fLow : kast.fUp;
  const frontBottom = fr.z0 - d.z;
  const items = [
    { n: nums.bottom, x: [0, bw], poly: rectYZ(0, 0, bd, DIKTE_9), off: [0, 0, -260], col: COL.ply2 },
    ...d.batt.map((c) => ({
      n: 16,
      x: [DIKTE, bw - DIKTE],
      poly: rectYZ(c - 9, DIKTE_9, c + 9, DIKTE_9 + 40),
      off: [0, 0, -120],
      col: COL.ply2,
    })),
    { n: nums.side, x: [0, DIKTE], poly: sideP, off: [-220, 0, 0], col: COL.ply },
    { n: nums.side, x: [bw - DIKTE, bw], poly: sideP, off: [220, 0, 0], col: COL.ply },
    {
      n: nums.front,
      x: [DIKTE, bw - DIKTE],
      poly: rectYZ(0, DIKTE_9, DIKTE, DIKTE_9 + d.Hf),
      off: [0, -170, 0],
      col: COL.ply,
    },
    {
      n: nums.back,
      x: [DIKTE, bw - DIKTE],
      poly: rectYZ(bd - DIKTE, DIKTE_9, bd, DIKTE_9 + d.hb),
      off: [0, 170, 0],
      col: COL.ply,
    },
    {
      n: nums.panel,
      x: [-31, bw + 31],
      poly: rectYZ(-18, frontBottom, 0, frontBottom + fr.h),
      off: [0, -420, 0],
      col: COL.front,
    },
  ];
  explode(svg, I, items);
  legend(svg, 960, 180, [nums.panel, nums.side, nums.front, nums.back, nums.bottom, 16]);
  [
    'Hoekverbindingen: schroef 4,5×50 door de ladezijde in de kopse kant',
    'van voor- en achterpaneel (voorboren 3 mm).',
    'Ladebodem 9 mm: schroeven 4×25 onderlangs, ca. elke 150 mm.',
    'Latten: lijmen en van onderaf vastschroeven (8× per lat).',
    'Voorpaneel: van binnenuit met 8 schroeven 4×30.',
    'Achterpaneel is laag (' + d.hb + ' mm): de zijkant loopt schuin naar beneden.',
  ].forEach((l, i) => svg.text(960, 390 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
}
addPage('Explosietekening onderste lade', '≈ 1:3 (isometrisch)', (svg) =>
  drawerExplode(svg, kast.low, { panel: 5, side: 8, front: 9, back: 10, bottom: 14 }),
);
addPage('Explosietekening bovenste lade', '≈ 1:3 (isometrisch)', (svg) =>
  drawerExplode(svg, kast.up, { panel: 6, side: 11, front: 12, back: 13, bottom: 15 }),
);
