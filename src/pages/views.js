'use strict';
const { dim } = require('../svg');
const { fmt } = require('../util');
const { COL } = require('../page');

module.exports = function ({ cfg, model, addPage }) {
  const { IN, FLAT_DEPTH } = cfg;
  const { THICKNESS, PHk, ANG, OX0, OZ0, OX1, OZ1, roofY, yi, cabinet, hx } = model;

  // ================= PAGE 2: front + plan =================
  addPage('Vooraanzicht en horizontale doorsnede', '1:2,2', (svg) => {
    const sc2 = Math.min(0.45, 780 / (OX1 - OX0), 700 / (IN.H + IN.D)),
      ox = 150,
      oy = 80;
    const X = (x) => ox + (x - OX0) * sc2,
      Z = (z) => oy + (OZ1 - z) * sc2;
    svg.text(ox, oy - 38, 'VOORAANZICHT', { anchor: 'start', size: 15, weight: 'bold', halo: false });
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
    dim(svg, X(0), Z(cabinet.H), X(0), Z(0), 62, cabinet.H + ' (kast)');
    dim(svg, X(OX0), Z(OZ1), X(OX0), Z(OZ0), 94, IN.H + ' (inbouwruimte)');
    dim(svg, X(0), Z(0), X(cabinet.W), Z(0), 28, cabinet.W + ' (kast en voorpanelen)');
    dim(svg, X(OX0), Z(OZ0), X(OX1), Z(OZ0), 56, IN.B + ' (inbouwruimte)');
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
    svg.text(X(cabinet.W / 2), Z(cabinet.fLow.h / 2) + 30, 'onderste lade', { size: 14, halo: false });
    svg.text(X(cabinet.W / 2), Z(cabinet.fUp.z0 + cabinet.fUp.h / 2) + 30, 'bovenste lade', { size: 14, halo: false });
    svg.text(X(cabinet.W) + 12, Z(cabinet.fLow.h) - 4, '3 mm voeg', { anchor: 'start', size: 11, halo: false });

    const ZS = 75; // section height
    const oy2 = oy + (OZ1 - OZ0) * sc2 + 135,
      Y = (y) => oy2 + (y + 18) * sc2;
    svg.text(ox, oy2 - 34, 'HORIZONTALE DOORSNEDE op ' + ZS + ' mm hoogte (onderste lade)', {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    const dBack = yi(ZS),
      dRoof = roofY(ZS);
    svg.rect(X(OX0), Y(-18), (OX1 - OX0) * sc2, (dRoof + 18) * sc2, { dash: '8,5', stroke: '#888' });
    const h = { fill: 'url(#hatch)', sw: 1 };
    svg.rect(X(0), Y(0), THICKNESS * sc2, dBack * sc2, h);
    svg.rect(X(cabinet.W - THICKNESS), Y(0), THICKNESS * sc2, dBack * sc2, h);
    svg.rect(X(0), Y(dBack), cabinet.W * sc2, PHk * sc2, h);
    svg.rect(X(0), Y(-18), cabinet.W * sc2, 18 * sc2, { fill: COL.front, sw: 1 });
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
      'ladebak onderste lade (binnenmaat ' + (cabinet.boxW - 2 * THICKNESS) + ' × ' + (b.D - 2 * THICKNESS) + ')',
      {
        size: 14,
        halo: false,
      },
    );
    const yb = Y(dRoof);
    dim(svg, X(0), yb, X(cabinet.W), yb, 22, String(cabinet.W));
    dim(svg, X(THICKNESS), yb, X(cabinet.W - THICKNESS), yb, 46, cabinet.inW + ' (binnenmaat kast)');
    dim(
      svg,
      X(bx0),
      yb,
      X(bx0 + cabinet.boxW),
      yb,
      70,
      cabinet.boxW + ' (ladebak, ' + fmt(cabinet.clr) + ' mm speling per zijde voor geleider)',
    );
    dim(svg, X(OX0), yb, X(OX1), yb, 94, String(IN.B));
    const xr = X(OX1);
    dim(svg, xr, Y(0), xr, Y(b.D), -22, b.D + ' (ladebak = geleiderlengte)');
    dim(svg, xr, Y(0), xr, Y(dBack), -50, fmt(dBack) + ' (zijwand op deze hoogte)');
    dim(svg, xr, Y(-18), xr, Y(dRoof), -78, fmt(dRoof + 18) + ' (inbouwruimte op deze hoogte)');
    const nt = [
      'SPELING EN MATEN',
      'Inbouwruimte B ' + IN.B + ' − 2 × 2 mm speling = kast ' + cabinet.W,
      'Kast ' + cabinet.W + ' − 2 × 18 mm zijwand = binnenbreedte ' + cabinet.inW,
      cabinet.inW +
        ' − 2 × ' +
        cabinet.clr +
        ' mm (geleider, ' +
        fmt(cabinet.clr) +
        ' mm per zijde) = ladebak ' +
        cabinet.boxW,
      'Inbouwruimte H ' +
        IN.H +
        ' − 2 mm = kast ' +
        cabinet.H +
        ' (18+' +
        cabinet.compLow +
        '+18+' +
        cabinet.compUp +
        '+18)',
      'Plafond: ' + FLAT_DEPTH + ' mm vlak, dan ' + fmt(ANG) + '° schuin naar de vloer (' + IN.D + ' mm)',
      'Achterwand schuin, 3 mm onder het plafond; ' + PHk + ' mm dik in doorsnede',
      'Zijwanden: ' + Math.round(yi(0)) + ' diep onder, ' + Math.round(yi(cabinet.H)) + ' diep boven',
      'Ladebak onder: ' +
        cabinet.low.D +
        ' diep, achterkant ' +
        cabinet.low.hb +
        ' hoog; boven: ' +
        cabinet.up.D +
        ' diep, ' +
        cabinet.up.hb +
        ' hoog',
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
