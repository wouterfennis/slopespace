'use strict';
const { dim, fitIso, rectYZ, prism, explode } = require('../svg');
const { FRONT_THICKNESS } = require('../constants');
const { COL } = require('../page');

module.exports = function ({ cfg, model, addPage, t }) {
  const { fmt } = t;
  const { IN, FLAT_DEPTH } = cfg;
  const { THICKNESS, ANG, OX0, OZ0, OYF, OYT, OX1, OZ1, yo, yi, cabinet, hx, sidePoly, hasTop } = model;

  // ================= PAGE 1: overview =================
  addPage(t('overview.title'), t('scale.isometric7'), (svg) => {
    const I = fitIso(
      [
        [OX0, -FRONT_THICKNESS, OZ0],
        [OX1, OYF, OZ1],
      ],
      190,
      170,
      1020,
      560,
    );
    // ceiling profile of the installation space on the right side face (dotted)
    const prof = [
      [-FRONT_THICKNESS, OZ0],
      [OYF, OZ0],
      [OYT, OZ1],
      [-FRONT_THICKNESS, OZ1],
    ].map((p) => I(OX1, p[0], p[1]));
    svg.poly(prof, { dash: '8,5', stroke: '#888', sw: 1 });
    explode(
      svg,
      I,
      [
        { x: [0, 18], poly: sidePoly.map((p) => [p[0], cabinet.H - p[1]]), col: COL.back },
        { x: [cabinet.W - 18, cabinet.W], poly: sidePoly.map((p) => [p[0], cabinet.H - p[1]]), col: COL.back },
        ...(hasTop
          ? [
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
            ]
          : []),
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
        {
          x: [0, cabinet.W],
          poly: rectYZ(-FRONT_THICKNESS, cabinet.fLow.z0, 0, cabinet.fLow.z0 + cabinet.fLow.h),
          col: COL.front,
        },
        {
          x: [0, cabinet.W],
          poly: rectYZ(-FRONT_THICKNESS, cabinet.fUp.z0, 0, cabinet.fUp.z0 + cabinet.fUp.h),
          col: COL.front,
        },
      ],
      false,
    );
    [cabinet.fLow, cabinet.fUp].forEach((fr) => {
      const zc = fr.z0 + fr.h / 2;
      hx.forEach((c) => {
        prism(svg, I, c - 85, c + 85, rectYZ(-FRONT_THICKNESS - 28, zc - 5, -FRONT_THICKNESS - 18, zc + 5), '#8d949b', {
          sw: 0.6,
        });
        [-80, 80].forEach((d) =>
          prism(
            svg,
            I,
            c + d - 5,
            c + d + 5,
            rectYZ(-FRONT_THICKNESS - 18, zc - 5, -FRONT_THICKNESS, zc + 5),
            '#8d949b',
            { sw: 0.6 },
          ),
        );
      });
    });
    dim(
      svg,
      ...I(0, -FRONT_THICKNESS, 0),
      ...I(cabinet.W, -FRONT_THICKNESS, 0),
      36,
      t('overview.dim.cabinetWidth', { cabinetWidth: cabinet.W }),
    );
    dim(
      svg,
      ...I(cabinet.W, -FRONT_THICKNESS, 0),
      ...I(cabinet.W, OYF, 0),
      36,
      t('overview.dim.roomDepth', { roomDepth: IN.D }),
    );
    dim(svg, ...I(0, -FRONT_THICKNESS, cabinet.fLow.h), ...I(0, -FRONT_THICKNESS, 0), 40, String(cabinet.fLow.h));
    dim(
      svg,
      ...I(0, -FRONT_THICKNESS, cabinet.H),
      ...I(0, -FRONT_THICKNESS, cabinet.fUp.z0),
      40,
      String(cabinet.fUp.h),
    );
    dim(svg, ...I(0, -FRONT_THICKNESS, cabinet.H), ...I(0, -FRONT_THICKNESS, 0), 85, String(cabinet.H));
    dim(
      svg,
      ...I(OX0, -FRONT_THICKNESS, OZ1),
      ...I(OX0, -FRONT_THICKNESS, OZ0),
      130,
      t('overview.dim.roomHeight', { roomHeight: IN.H }),
    );
    svg.text(700, 100, t('overview.heading'), {
      size: 22,
      weight: 'bold',
      halo: false,
    });
    svg.text(
      700,
      128,
      t(hasTop ? 'overview.subheading' : 'overview.subheadingNoFlat', {
        cabinetWidth: cabinet.W,
        cabinetHeight: cabinet.H,
        flatDepth: FLAT_DEPTH,
        angle: fmt(ANG),
        roomDepth: IN.D,
      }),
      { size: 14, halo: false },
    );
    [
      t('overview.note.cabinet', { sideDepthLower: Math.round(yi(0)), sideDepthUpper: Math.round(yi(cabinet.H)) }),
      t('overview.note.drawers', {
        lowerSlideLength: cabinet.low.D,
        lowerCompartment: cabinet.compLow,
        upperSlideLength: cabinet.up.D,
        upperCompartment: cabinet.compUp,
      }),
      t('overview.note.wedge'),
      t('overview.note.handles'),
    ].forEach((l, i) => svg.text(60, 920 + i * 22, l, { anchor: 'start', size: 14, halo: false }));
  });
};
