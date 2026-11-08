'use strict';
const { fitIso, rectYZ, explode, legend } = require('../svg');
const { COL } = require('../page');

module.exports = function ({ cfg, model, addPage }) {
  const { THICKNESS, THICKNESS_9, cabinet, nr, part } = model;

  // ================= PAGE 5/6: exploded drawer =================
  function drawerExplode(svg, d, nums) {
    const I = fitIso(
      [
        [-250, -470, -280],
        [cabinet.boxW + 250, d.D + 200, d.to + 20],
      ],
      60,
      150,
      880,
      800,
    );
    const bw = cabinet.boxW,
      bd = d.D;
    const sideP = [
      [0, THICKNESS_9],
      [bd, THICKNESS_9],
      [bd, THICKNESS_9 + d.hb],
      [d.u1, THICKNESS_9 + d.Hf],
      [0, THICKNESS_9 + d.Hf],
    ];
    const fr = d === cabinet.low ? cabinet.fLow : cabinet.fUp;
    const frontBottom = fr.z0 - d.z;
    const items = [
      { n: nr(nums.bottom), x: [0, bw], poly: rectYZ(0, 0, bd, THICKNESS_9), off: [0, 0, -260], col: COL.ply2 },
      ...d.batt.map((c) => ({
        n: nr('batten'),
        x: [THICKNESS, bw - THICKNESS],
        poly: rectYZ(c - 9, THICKNESS_9, c + 9, THICKNESS_9 + 40),
        off: [0, 0, -120],
        col: COL.ply2,
      })),
      { n: nr(nums.side), x: [0, THICKNESS], poly: sideP, off: [-220, 0, 0], col: COL.ply },
      { n: nr(nums.side), x: [bw - THICKNESS, bw], poly: sideP, off: [220, 0, 0], col: COL.ply },
      {
        n: nr(nums.front),
        x: [THICKNESS, bw - THICKNESS],
        poly: rectYZ(0, THICKNESS_9, THICKNESS, THICKNESS_9 + d.Hf),
        off: [0, -170, 0],
        col: COL.ply,
      },
      {
        n: nr(nums.back),
        x: [THICKNESS, bw - THICKNESS],
        poly: rectYZ(bd - THICKNESS, THICKNESS_9, bd, THICKNESS_9 + d.hb),
        off: [0, 170, 0],
        col: COL.ply,
      },
      {
        n: nr(nums.panel),
        x: [-31, bw + 31],
        poly: rectYZ(-18, frontBottom, 0, frontBottom + fr.h),
        off: [0, -420, 0],
        col: COL.front,
      },
    ];
    explode(svg, I, items);
    legend(svg, 960, 180, [nums.panel, nums.side, nums.front, nums.back, nums.bottom, 'batten'], part);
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
    drawerExplode(svg, cabinet.low, {
      panel: 'frontPanelLower',
      side: 'drawerSideLower',
      front: 'drawerFrontLower',
      back: 'drawerBackLower',
      bottom: 'drawerBottomLower',
    }),
  );
  addPage('Explosietekening bovenste lade', '≈ 1:3 (isometrisch)', (svg) =>
    drawerExplode(svg, cabinet.up, {
      panel: 'frontPanelUpper',
      side: 'drawerSideUpper',
      front: 'drawerFrontUpper',
      back: 'drawerBackUpper',
      bottom: 'drawerBottomUpper',
    }),
  );
};
