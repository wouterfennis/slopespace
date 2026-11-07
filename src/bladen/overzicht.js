'use strict';
const { dim, fitIso, rectYZ, prism, explode } = require('../svg');
const { fmt } = require('../util');
const { COL } = require('../pagina');

module.exports = function ({ cfg, model, addPage }) {
  const { IN, VLAK } = cfg;
  const { DIKTE, ANG, OX0, OZ0, OYF, OYT, OX1, OZ1, yo, yi, kast, hx, sidePoly } = model;

  // ================= PAGE 1: overzicht =================
  addPage('Overzicht', '≈ 1:7 (isometrisch)', (svg) => {
    const I = fitIso(
      [
        [OX0, -18, OZ0],
        [OX1, OYF, OZ1],
      ],
      200,
      200,
      1130,
      670,
    );
    // plafondprofiel inbouwruimte op rechter zijvlak (stippel)
    const prof = [
      [-18, OZ0],
      [OYF, OZ0],
      [OYT, OZ1],
      [-18, OZ1],
    ].map((p) => I(OX1, p[0], p[1]));
    svg.poly(prof, { dash: '8,5', stroke: '#888', sw: 1 });
    explode(
      svg,
      I,
      [
        { x: [0, 18], poly: sidePoly.map((p) => [p[0], kast.H - p[1]]), col: COL.back },
        { x: [kast.W - 18, kast.W], poly: sidePoly.map((p) => [p[0], kast.H - p[1]]), col: COL.back },
        {
          x: [18, kast.W - 18],
          poly: [
            [0, kast.H - DIKTE],
            [yi(kast.H - DIKTE), kast.H - DIKTE],
            [yi(kast.H), kast.H],
            [0, kast.H],
          ],
          col: COL.back,
        },
        {
          x: [0, kast.W],
          poly: [
            [yi(0), 0],
            [yo(0), 0],
            [yo(kast.H), kast.H],
            [yi(kast.H), kast.H],
          ],
          col: COL.back,
        },
        { x: [0, kast.W], poly: rectYZ(-18, kast.fLow.z0, 0, kast.fLow.z0 + kast.fLow.h), col: COL.front },
        { x: [0, kast.W], poly: rectYZ(-18, kast.fUp.z0, 0, kast.fUp.z0 + kast.fUp.h), col: COL.front },
      ],
      false,
    );
    [kast.fLow, kast.fUp].forEach((fr) => {
      const zc = fr.z0 + fr.h / 2;
      hx.forEach((c) => {
        prism(svg, I, c - 85, c + 85, rectYZ(-18 - 28, zc - 5, -18 - 18, zc + 5), '#8d949b', { sw: 0.6 });
        [-80, 80].forEach((d) =>
          prism(svg, I, c + d - 5, c + d + 5, rectYZ(-18 - 18, zc - 5, -18, zc + 5), '#8d949b', { sw: 0.6 }),
        );
      });
    });
    dim(svg, ...I(0, -18, 0), ...I(kast.W, -18, 0), 36, kast.W + ' (kast)');
    dim(svg, ...I(kast.W, -18, 0), ...I(kast.W, OYF, 0), 36, IN.D + ' (inbouwruimte op de vloer)');
    dim(svg, ...I(0, -18, kast.fLow.h), ...I(0, -18, 0), 40, String(kast.fLow.h));
    dim(svg, ...I(0, -18, kast.H), ...I(0, -18, kast.fUp.z0), 40, String(kast.fUp.h));
    dim(svg, ...I(0, -18, kast.H), ...I(0, -18, 0), 85, String(kast.H));
    dim(svg, ...I(OX0, -18, OZ1), ...I(OX0, -18, OZ0), 130, 'inbouwruimte ' + IN.H);
    svg.text(700, 100, 'Ladeblok voor onder knieschot — 2 laden, volledig uittrekbaar', {
      size: 22,
      weight: 'bold',
      halo: false,
    });
    svg.text(
      700,
      128,
      'Kast ' +
        kast.W +
        ' × ' +
        kast.H +
        ' mm, achterkant schuin: plafond ' +
        VLAK +
        ' mm vlak, daarna ' +
        fmt(ANG) +
        '° schuin naar de vloer op ' +
        IN.D +
        ' mm',
      { size: 14, halo: false },
    );
    [
      'Kast: 18 mm multiplex; zijwanden zijn trapezia (' +
        Math.round(yi(0)) +
        ' onder, ' +
        Math.round(yi(kast.H)) +
        ' boven). Achterwand 9 mm in twee schuine helften.',
      'Onderste lade: geleider ' +
        kast.low.D +
        ' mm, vak ' +
        kast.compLow +
        ' mm hoog. Bovenste lade: geleider ' +
        kast.up.D +
        ' mm, vak ' +
        kast.compUp +
        ' mm hoog.',
      'Ladebakken hebben een schuine achterkant die de dakhelling volgt; voorpanelen zijn rechthoekig, opliggend, 3 mm voeg.',
      'Per lade 2 greepstangen, 160 mm hartafstand.',
    ].forEach((l, i) => svg.text(60, 920 + i * 22, l, { anchor: 'start', size: 14, halo: false }));
  });
};
