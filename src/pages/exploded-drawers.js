'use strict';
const { fitIso, rectYZ, explode, legend } = require('../svg');
const { GROOVE_DEPTH, GROOVE_OFFSET, BOTTOM_RISE, FRONT_THICKNESS } = require('../constants');
const { COL } = require('../page');

module.exports = function ({ cfg, model, addPage, t }) {
  const { THICKNESS, THICKNESS_9, cabinet, nr, part, hasBattens } = model;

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
      [0, 0],
      [bd, 0],
      [bd, d.hb],
      [d.u1, d.Hf],
      [0, d.Hf],
    ];
    const fr = d === cabinet.low ? cabinet.fLow : cabinet.fUp;
    const frontBottom = fr.z0 - d.z;
    const items = [
      {
        n: nr(nums.bottom),
        x: [THICKNESS - GROOVE_DEPTH, bw - THICKNESS + GROOVE_DEPTH],
        poly: rectYZ(THICKNESS - GROOVE_DEPTH, GROOVE_OFFSET, bd - THICKNESS + GROOVE_DEPTH, BOTTOM_RISE),
        off: [0, 0, -260],
        col: COL.ply2,
      },
      ...d.batt.map((c) => ({
        n: nr('batten'),
        x: [THICKNESS, bw - THICKNESS],
        poly: rectYZ(c - 9, BOTTOM_RISE, c + 9, BOTTOM_RISE + 40),
        off: [0, 0, -120],
        col: COL.ply2,
      })),
      { n: nr(nums.side), x: [0, THICKNESS], poly: sideP, off: [-220, 0, 0], col: COL.ply },
      { n: nr(nums.side), x: [bw - THICKNESS, bw], poly: sideP, off: [220, 0, 0], col: COL.ply },
      {
        n: nr(nums.front),
        x: [THICKNESS, bw - THICKNESS],
        poly: rectYZ(0, 0, THICKNESS, d.Hf),
        off: [0, -170, 0],
        col: COL.ply,
      },
      {
        n: nr(nums.back),
        x: [THICKNESS, bw - THICKNESS],
        poly: rectYZ(bd - THICKNESS, 0, bd, d.hb),
        off: [0, 170, 0],
        col: COL.ply,
      },
      {
        n: nr(nums.panel),
        x: [-31, bw + 31],
        poly: rectYZ(-FRONT_THICKNESS, frontBottom, 0, frontBottom + fr.h),
        off: [0, -420, 0],
        col: COL.front,
      },
    ];
    explode(svg, I, items);
    legend(
      svg,
      960,
      180,
      [nums.panel, nums.side, nums.front, nums.back, nums.bottom, ...(hasBattens ? ['batten'] : [])],
      part,
      t,
    );
    [
      t('explodedDrawers.corners1'),
      t('explodedDrawers.corners2'),
      t('explodedDrawers.groove', { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET }),
      t('explodedDrawers.bottom'),
      ...(hasBattens ? [t('explodedDrawers.battens')] : []),
      t('explodedDrawers.front'),
      t('explodedDrawers.back', { backHeight: d.hb }),
    ].forEach((l, i) => svg.text(960, 390 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
  }
  addPage(t('explodedDrawers.titleLower'), t('scale.isometric3'), (svg) =>
    drawerExplode(svg, cabinet.low, {
      panel: 'frontPanelLower',
      side: 'drawerSideLower',
      front: 'drawerFrontLower',
      back: 'drawerBackLower',
      bottom: 'drawerBottomLower',
    }),
  );
  addPage(t('explodedDrawers.titleUpper'), t('scale.isometric3'), (svg) =>
    drawerExplode(svg, cabinet.up, {
      panel: 'frontPanelUpper',
      side: 'drawerSideUpper',
      front: 'drawerFrontUpper',
      back: 'drawerBackUpper',
      bottom: 'drawerBottomUpper',
    }),
  );
};
