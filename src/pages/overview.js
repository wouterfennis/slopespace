'use strict';
const { dim, fitIso, rectYZ, prism, explode } = require('../svg');
const { fmt } = require('../util');
const { COL } = require('../page');

module.exports = function ({ cfg, model, addPage }) {
  const { IN, FLAT_DEPTH } = cfg;
  const { THICKNESS, ANG, OX0, OZ0, OYF, OYT, OX1, OZ1, yo, yi, cabinet, hx, sidePoly } = model;

  // ================= PAGE 1: overview =================
  addPage('Overzicht', '≈ 1:7 (isometrisch)', (svg) => {
    const I = fitIso(
      [
        [OX0, -18, OZ0],
        [OX1, OYF, OZ1],
      ],
      190,
      170,
      1020,
      560,
    );
    // ceiling profile of the installation space on the right side face (dotted)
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
        { x: [0, 18], poly: sidePoly.map((p) => [p[0], cabinet.H - p[1]]), col: COL.back },
        { x: [cabinet.W - 18, cabinet.W], poly: sidePoly.map((p) => [p[0], cabinet.H - p[1]]), col: COL.back },
        {
          x: [18, cabinet.W - 18],
          poly: [
            [0, cabinet.H - THICKNESS],
            [yi(cabinet.H - THICKNESS), cabinet.H - THICKNESS],
            [yi(cabinet.H), cabinet.H],
            [0, cabinet.H],
          ],
          col: COL.back,
        },
        {
          x: [0, cabinet.W],
          poly: [
            [yi(0), 0],
            [yo(0), 0],
            [yo(cabinet.H), cabinet.H],
            [yi(cabinet.H), cabinet.H],
          ],
          col: COL.back,
        },
        { x: [0, cabinet.W], poly: rectYZ(-18, cabinet.fLow.z0, 0, cabinet.fLow.z0 + cabinet.fLow.h), col: COL.front },
        { x: [0, cabinet.W], poly: rectYZ(-18, cabinet.fUp.z0, 0, cabinet.fUp.z0 + cabinet.fUp.h), col: COL.front },
      ],
      false,
    );
    [cabinet.fLow, cabinet.fUp].forEach((fr) => {
      const zc = fr.z0 + fr.h / 2;
      hx.forEach((c) => {
        prism(svg, I, c - 85, c + 85, rectYZ(-18 - 28, zc - 5, -18 - 18, zc + 5), '#8d949b', { sw: 0.6 });
        [-80, 80].forEach((d) =>
          prism(svg, I, c + d - 5, c + d + 5, rectYZ(-18 - 18, zc - 5, -18, zc + 5), '#8d949b', { sw: 0.6 }),
        );
      });
    });
    dim(svg, ...I(0, -18, 0), ...I(cabinet.W, -18, 0), 36, cabinet.W + ' (kast)');
    dim(svg, ...I(cabinet.W, -18, 0), ...I(cabinet.W, OYF, 0), 36, IN.D + ' (inbouwruimte op de vloer)');
    dim(svg, ...I(0, -18, cabinet.fLow.h), ...I(0, -18, 0), 40, String(cabinet.fLow.h));
    dim(svg, ...I(0, -18, cabinet.H), ...I(0, -18, cabinet.fUp.z0), 40, String(cabinet.fUp.h));
    dim(svg, ...I(0, -18, cabinet.H), ...I(0, -18, 0), 85, String(cabinet.H));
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
        cabinet.W +
        ' × ' +
        cabinet.H +
        ' mm, achterkant schuin: plafond ' +
        FLAT_DEPTH +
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
        Math.round(yi(cabinet.H)) +
        ' boven). Achterwand 9 mm in twee schuine helften.',
      'Onderste lade: geleider ' +
        cabinet.low.D +
        ' mm, vak ' +
        cabinet.compLow +
        ' mm hoog. Bovenste lade: geleider ' +
        cabinet.up.D +
        ' mm, vak ' +
        cabinet.compUp +
        ' mm hoog.',
      'Ladebakken hebben een schuine achterkant die de dakhelling volgt; voorpanelen zijn rechthoekig, opliggend, 3 mm voeg.',
      'Per lade 2 greepstangen, 160 mm hartafstand.',
    ].forEach((l, i) => svg.text(60, 920 + i * 22, l, { anchor: 'start', size: 14, halo: false }));
  });
};
