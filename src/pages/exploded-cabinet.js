'use strict';
const { fitIso, explode, legend } = require('../svg');
const { COL } = require('../page');

module.exports = function ({ cfg, model, addPage, t }) {
  const { fmt } = t;
  const { THICKNESS, BEVEL, slope, yo, yi, cabinet, sidePoly, nr, part, hasTop } = model;

  addPage(t('explodedCabinet.title'), t('scale.isometric3'), (svg) => {
    const I = fitIso(
      [
        [-200, 0, -200],
        [cabinet.W + 200, Math.max(900, yo(0) + 120), cabinet.H + 200],
      ],
      60,
      150,
      880,
      800,
    );
    const nrm = [1 / Math.hypot(1, slope), slope / Math.hypot(1, slope)];
    explode(svg, I, [
      { n: nr('sideWall'), x: [0, THICKNESS], poly: sidePoly, off: [-200, 0, 0], col: COL.ply },
      { n: nr('sideWall'), x: [cabinet.W - THICKNESS, cabinet.W], poly: sidePoly, off: [200, 0, 0], col: COL.ply },
      {
        n: nr('base'),
        x: [THICKNESS, cabinet.W - THICKNESS],
        poly: [
          [0, 0],
          [yi(0), 0],
          [yi(18), 18],
          [0, 18],
        ],
        off: [0, 0, -200],
        col: COL.ply2,
      },
      {
        n: nr('divider'),
        x: [THICKNESS, cabinet.W - THICKNESS],
        poly: [
          [0, cabinet.shelf0],
          [yi(cabinet.shelf0), cabinet.shelf0],
          [yi(cabinet.shelf1), cabinet.shelf1],
          [0, cabinet.shelf1],
        ],
        col: COL.ply2,
      },
      ...(hasTop
        ? [
            {
              n: nr('top'),
              x: [THICKNESS, cabinet.W - THICKNESS],
              poly: [
                [0, cabinet.H - THICKNESS],
                [yi(cabinet.H - THICKNESS), cabinet.H - THICKNESS],
                [yi(cabinet.H), cabinet.H],
                [0, cabinet.H],
              ],
              off: [0, 0, 200],
              col: COL.ply2,
            },
          ]
        : []),
      {
        n: nr('backPanel'),
        x: [0, cabinet.W / 2],
        poly: [
          [yi(0), 0],
          [yo(0), 0],
          [yo(cabinet.H), cabinet.H],
          [yi(cabinet.H), cabinet.H],
        ],
        off: [-20, 260 * nrm[0], 260 * nrm[1]],
        col: COL.back,
      },
      {
        n: nr('backPanel'),
        x: [cabinet.W / 2, cabinet.W],
        poly: [
          [yi(0), 0],
          [yo(0), 0],
          [yo(cabinet.H), cabinet.H],
          [yi(cabinet.H), cabinet.H],
        ],
        off: [20, 260 * nrm[0], 260 * nrm[1]],
        col: COL.back,
      },
    ]);
    svg.text(
      60,
      110,
      t('explodedCabinet.assembly', { lowerCompartment: cabinet.compLow, upperCompartment: cabinet.compUp }),
      { anchor: 'start', size: 14, halo: false },
    );
    legend(svg, 960, 180, ['sideWall', ...(hasTop ? ['top'] : []), 'base', 'divider', 'backPanel'], part, t);
    [
      t('explodedCabinet.joints1'),
      t(hasTop ? 'explodedCabinet.joints2' : 'explodedCabinet.joints2NoTop'),
      t(hasTop ? 'explodedCabinet.joints3' : 'explodedCabinet.joints3NoTop'),
      t(hasTop ? 'explodedCabinet.bevel1' : 'explodedCabinet.bevel1NoTop', { bevel: fmt(BEVEL) }),
      t('explodedCabinet.bevel2'),
      t('explodedCabinet.backPanel'),
    ].forEach((l, i) => svg.text(960, 360 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
  });
};
