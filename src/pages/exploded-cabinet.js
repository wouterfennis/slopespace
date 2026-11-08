'use strict';
const { fitIso, explode, legend } = require('../svg');
const { fmt } = require('../util');
const { COL } = require('../page');

module.exports = function ({ cfg, model, addPage }) {
  const { THICKNESS, BEVEL, slope, yo, yi, cabinet, sidePoly, nr, part } = model;

  addPage('Explosietekening kast', '≈ 1:3 (isometrisch)', (svg) => {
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
      'Montage: bodem plat op de vloer, zijwanden rechtop, dan tussenschot en bovenblad met afstandsblokken (' +
        cabinet.compLow +
        ' en ' +
        cabinet.compUp +
        ' mm).',
      { anchor: 'start', size: 14, halo: false },
    );
    legend(svg, 960, 180, ['sideWall', 'top', 'base', 'divider', 'backPanel'], part);
    [
      'Verbindingen: schroeven 5×60 vanuit de buitenzijde van de zijwand',
      'in de kopse kant van bodem, tussenschot en bovenblad (5, 3 en 2 per hoek, voorboren).',
      'Achterkanten van bodem, tussenschot en bovenblad ' + fmt(BEVEL) + '° afgeschuind,',
      'zodat de schuine achterwand er vlak tegenaan ligt.',
      'Achterwand: schroeven 4×30, ca. elke 150 mm, op alle randen.',
    ].forEach((l, i) => svg.text(960, 360 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
  });
};
