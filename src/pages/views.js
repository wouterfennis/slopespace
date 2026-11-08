'use strict';
const { dim } = require('../svg');
const { FRONT_THICKNESS } = require('../constants');
const { COL } = require('../page');

module.exports = function ({ cfg, model, addPage, t }) {
  const { fmt } = t;
  const { IN, FLAT_DEPTH } = cfg;
  const { THICKNESS, PHk, ANG, OX0, OZ0, OX1, OZ1, roofY, yi, cabinet, hx, hasTop } = model;

  // ================= PAGE 2: front + plan =================
  addPage(t('views.title'), '1:2,2', (svg) => {
    const sc2 = Math.min(0.45, 780 / (OX1 - OX0), 700 / (IN.H + IN.D)),
      ox = 150,
      oy = 80;
    const X = (x) => ox + (x - OX0) * sc2,
      Z = (z) => oy + (OZ1 - z) * sc2;
    svg.text(ox, oy - 38, t('views.front.heading'), { anchor: 'start', size: 15, weight: 'bold', halo: false });
    svg.rect(X(OX0), Z(OZ1), (OX1 - OX0) * sc2, (OZ1 - OZ0) * sc2, { dash: '8,5', stroke: '#888' });
    svg.rect(X(0), Z(cabinet.H), cabinet.W * sc2, cabinet.H * sc2, { sw: 0.8, stroke: '#999' });
    [cabinet.fLow, cabinet.fUp].forEach((fr) => {
      svg.rect(X(0), Z(fr.z0 + fr.h), cabinet.W * sc2, fr.h * sc2, { fill: COL.front, sw: 1.4 });
      const zc = fr.z0 + fr.h / 2;
      hx.forEach((c) => {
        svg.rect(X(c - 90), Z(zc + 6), 180 * sc2, 12 * sc2, { fill: '#8d949b', sw: 0.8 });
        [-80, 80].forEach((d) => svg.circle(X(c + d), Z(zc), 2.2, { fill: '#333' }));
      });
    });
    dim(svg, X(0), Z(cabinet.fLow.h), X(0), Z(0), 30, String(cabinet.fLow.h));
    dim(svg, X(0), Z(cabinet.H), X(0), Z(cabinet.fUp.z0), 30, String(cabinet.fUp.h));
    dim(svg, X(0), Z(cabinet.H), X(0), Z(0), 62, t('views.dim.cabinetHeight', { cabinetHeight: cabinet.H }));
    dim(svg, X(OX0), Z(OZ1), X(OX0), Z(OZ0), 94, t('views.dim.roomHeight', { roomHeight: IN.H }));
    dim(svg, X(0), Z(0), X(cabinet.W), Z(0), 28, t('views.dim.cabinetWidth', { cabinetWidth: cabinet.W }));
    dim(svg, X(OX0), Z(OZ0), X(OX1), Z(OZ0), 56, t('views.dim.roomWidth', { roomWidth: IN.B }));
    dim(svg, X(0), Z(cabinet.H), X(hx[0]), Z(cabinet.H), -26, fmt(cabinet.W / 4));
    dim(svg, X(hx[0]), Z(cabinet.H), X(hx[1]), Z(cabinet.H), -26, fmt(cabinet.W / 2));
    dim(svg, X(hx[1]), Z(cabinet.H), X(cabinet.W), Z(cabinet.H), -26, fmt(cabinet.W / 4));
    dim(svg, X(cabinet.W), Z(cabinet.fLow.h / 2), X(cabinet.W), Z(0), -22, fmt(cabinet.fLow.h / 2));
    dim(
      svg,
      X(cabinet.W),
      Z(cabinet.fUp.z0 + cabinet.fUp.h / 2),
      X(cabinet.W),
      Z(cabinet.fUp.z0),
      -22,
      fmt(cabinet.fUp.h / 2),
    );
    svg.text(X(cabinet.W / 2), Z(cabinet.fLow.h / 2) + 30, t('views.label.lowerDrawer'), { size: 14, halo: false });
    svg.text(X(cabinet.W / 2), Z(cabinet.fUp.z0 + cabinet.fUp.h / 2) + 30, t('views.label.upperDrawer'), {
      size: 14,
      halo: false,
    });
    svg.text(X(cabinet.W) + 12, Z(cabinet.fLow.h) - 4, t('views.label.gap'), {
      anchor: 'start',
      size: 11,
      halo: false,
    });

    const ZS = 75; // section height
    const oy2 = oy + (OZ1 - OZ0) * sc2 + 135,
      Y = (y) => oy2 + (y + FRONT_THICKNESS) * sc2;
    svg.text(ox, oy2 - 34, t('views.section.heading', { sectionHeight: ZS }), {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    const dBack = yi(ZS),
      dRoof = roofY(ZS);
    svg.rect(X(OX0), Y(-FRONT_THICKNESS), (OX1 - OX0) * sc2, (dRoof + FRONT_THICKNESS) * sc2, {
      dash: '8,5',
      stroke: '#888',
    });
    const h = { fill: 'url(#hatch)', sw: 1 };
    svg.rect(X(0), Y(0), THICKNESS * sc2, dBack * sc2, h);
    svg.rect(X(cabinet.W - THICKNESS), Y(0), THICKNESS * sc2, dBack * sc2, h);
    svg.rect(X(0), Y(dBack), cabinet.W * sc2, PHk * sc2, h);
    svg.rect(X(0), Y(-FRONT_THICKNESS), cabinet.W * sc2, FRONT_THICKNESS * sc2, { fill: COL.front, sw: 1 });
    const b = cabinet.low,
      bx0 = THICKNESS + cabinet.clr;
    svg.rect(X(bx0), Y(0), THICKNESS * sc2, b.D * sc2, h);
    svg.rect(X(bx0 + cabinet.boxW - THICKNESS), Y(0), THICKNESS * sc2, b.D * sc2, h);
    svg.rect(X(bx0 + THICKNESS), Y(0), (cabinet.boxW - 2 * THICKNESS) * sc2, THICKNESS * sc2, h);
    svg.rect(X(bx0 + THICKNESS), Y(b.D - THICKNESS), (cabinet.boxW - 2 * THICKNESS) * sc2, THICKNESS * sc2, h);
    svg.rect(X(THICKNESS), Y(0), cabinet.clr * sc2, b.D * sc2, { fill: '#999', sw: 0.6 });
    svg.rect(X(cabinet.W - THICKNESS - cabinet.clr), Y(0), cabinet.clr * sc2, b.D * sc2, { fill: '#999', sw: 0.6 });
    svg.text(
      X(cabinet.W / 2),
      Y(300),
      t('views.label.lowerBox', { innerBoxWidth: cabinet.boxW - 2 * THICKNESS, innerBoxDepth: b.D - 2 * THICKNESS }),
      {
        size: 14,
        halo: false,
      },
    );
    const yb = Y(dRoof);
    dim(svg, X(0), yb, X(cabinet.W), yb, 22, String(cabinet.W));
    dim(
      svg,
      X(THICKNESS),
      yb,
      X(cabinet.W - THICKNESS),
      yb,
      46,
      t('views.dim.innerWidth', { innerWidth: cabinet.inW }),
    );
    dim(
      svg,
      X(bx0),
      yb,
      X(bx0 + cabinet.boxW),
      yb,
      70,
      t('views.dim.boxWidth', { boxWidth: cabinet.boxW, clearance: fmt(cabinet.clr) }),
    );
    dim(svg, X(OX0), yb, X(OX1), yb, 94, String(IN.B));
    const xr = X(OX1);
    dim(svg, xr, Y(0), xr, Y(b.D), -22, t('views.dim.boxDepth', { boxDepth: b.D }));
    dim(svg, xr, Y(0), xr, Y(dBack), -50, t('views.dim.sideDepth', { sideDepth: fmt(dBack) }));
    dim(
      svg,
      xr,
      Y(-FRONT_THICKNESS),
      xr,
      Y(dRoof),
      -78,
      t('views.dim.roomDepthHere', { roomDepthHere: fmt(dRoof + FRONT_THICKNESS) }),
    );
    const nt = [
      t('views.notes.heading'),
      t('views.notes.width', { roomWidth: IN.B, cabinetWidth: cabinet.W }),
      t('views.notes.innerWidth', { cabinetWidth: cabinet.W, innerWidth: cabinet.inW }),
      t('views.notes.boxWidth', {
        innerWidth: cabinet.inW,
        clearanceRaw: cabinet.clr,
        clearance: fmt(cabinet.clr),
        boxWidth: cabinet.boxW,
      }),
      t('views.notes.height', {
        roomHeight: IN.H,
        cabinetHeight: cabinet.H,
        lowerCompartment: cabinet.compLow,
        upperCompartment: cabinet.compUp,
      }),
      t(hasTop ? 'views.notes.ceiling' : 'views.notes.ceilingNoFlat', {
        flatDepth: FLAT_DEPTH,
        angle: fmt(ANG),
        roomDepth: IN.D,
      }),
      t('views.notes.backPanel', { backPanelThickness: PHk }),
      t('views.notes.sideWalls', { sideDepthLower: Math.round(yi(0)), sideDepthUpper: Math.round(yi(cabinet.H)) }),
      t('views.notes.boxes', {
        lowerSlideLength: cabinet.low.D,
        lowerBackHeight: cabinet.low.hb,
        upperSlideLength: cabinet.up.D,
        upperBackHeight: cabinet.up.hb,
      }),
    ];
    nt.forEach((l, i) =>
      svg.text(960, 120 + i * 22, l, {
        anchor: 'start',
        size: i ? 14 : 15,
        weight: i ? 'normal' : 'bold',
        halo: false,
      }),
    );
  });
};
