'use strict';
const { DIKTE, BEVEL, fmt, helling, yo, yi, kast, sidePoly } = require('../model');
const { fitIso, explode, legend } = require('../svg');
const { addPage, COL } = require('../pagina');

addPage('Explosietekening kast', '≈ 1:3 (isometrisch)', (svg) => {
  const I = fitIso(
    [
      [-200, 0, -200],
      [kast.W + 200, Math.max(900, yo(0) + 120), kast.H + 200],
    ],
    60,
    150,
    880,
    800,
  );
  const nrm = [1 / Math.hypot(1, helling), helling / Math.hypot(1, helling)];
  explode(svg, I, [
    { n: 1, x: [0, DIKTE], poly: sidePoly, off: [-200, 0, 0], col: COL.ply },
    { n: 1, x: [kast.W - DIKTE, kast.W], poly: sidePoly, off: [200, 0, 0], col: COL.ply },
    {
      n: 3,
      x: [DIKTE, kast.W - DIKTE],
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
      n: 4,
      x: [DIKTE, kast.W - DIKTE],
      poly: [
        [0, kast.shelf0],
        [yi(kast.shelf0), kast.shelf0],
        [yi(kast.shelf1), kast.shelf1],
        [0, kast.shelf1],
      ],
      col: COL.ply2,
    },
    {
      n: 2,
      x: [DIKTE, kast.W - DIKTE],
      poly: [
        [0, kast.H - DIKTE],
        [yi(kast.H - DIKTE), kast.H - DIKTE],
        [yi(kast.H), kast.H],
        [0, kast.H],
      ],
      off: [0, 0, 200],
      col: COL.ply2,
    },
    {
      n: 7,
      x: [0, kast.W / 2],
      poly: [
        [yi(0), 0],
        [yo(0), 0],
        [yo(kast.H), kast.H],
        [yi(kast.H), kast.H],
      ],
      off: [-20, 260 * nrm[0], 260 * nrm[1]],
      col: COL.back,
    },
    {
      n: 7,
      x: [kast.W / 2, kast.W],
      poly: [
        [yi(0), 0],
        [yo(0), 0],
        [yo(kast.H), kast.H],
        [yi(kast.H), kast.H],
      ],
      off: [20, 260 * nrm[0], 260 * nrm[1]],
      col: COL.back,
    },
  ]);
  svg.text(
    60,
    110,
    'Montage: bodem plat op de vloer, zijwanden rechtop, dan tussenschot en bovenblad met afstandsblokken (' +
      kast.compLow +
      ' en ' +
      kast.compUp +
      ' mm).',
    { anchor: 'start', size: 14, halo: false },
  );
  legend(svg, 960, 180, [1, 2, 3, 4, 7]);
  [
    'Verbindingen: schroeven 5×60 vanuit de buitenzijde van de zijwand',
    'in de kopse kant van bodem, tussenschot en bovenblad (5, 3 en 2 per hoek, voorboren).',
    'Achterkanten van bodem, tussenschot en bovenblad ' + fmt(BEVEL) + '° afgeschuind,',
    'zodat de schuine achterwand er vlak tegenaan ligt.',
    'Achterwand: schroeven 4×30, ca. elke 150 mm, op alle randen.',
  ].forEach((l, i) => svg.text(960, 360 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
});
