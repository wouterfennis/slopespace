'use strict';
const { dim } = require('../svg');
const { fmt } = require('../util');
const { COL } = require('../pagina');

module.exports = function ({ cfg, model, addPage }) {
  const { IN, VLAK } = cfg;
  const { DIKTE, PHk, ANG, OX0, OZ0, OX1, OZ1, roofY, yi, kast, hx } = model;

  // ================= PAGE 2: voor + plan =================
  addPage('Vooraanzicht en horizontale doorsnede', '1:2,2', (svg) => {
    const sc2 = Math.min(0.45, 780 / (OX1 - OX0), 700 / (IN.H + IN.D)),
      ox = 150,
      oy = 80;
    const X = (x) => ox + (x - OX0) * sc2,
      Z = (z) => oy + (OZ1 - z) * sc2;
    svg.text(ox, oy - 38, 'VOORAANZICHT', { anchor: 'start', size: 15, weight: 'bold', halo: false });
    svg.rect(X(OX0), Z(OZ1), (OX1 - OX0) * sc2, (OZ1 - OZ0) * sc2, { dash: '8,5', stroke: '#888' });
    svg.rect(X(0), Z(kast.H), kast.W * sc2, kast.H * sc2, { sw: 0.8, stroke: '#999' });
    [kast.fLow, kast.fUp].forEach((fr) => {
      svg.rect(X(0), Z(fr.z0 + fr.h), kast.W * sc2, fr.h * sc2, { fill: COL.front, sw: 1.4 });
      const zc = fr.z0 + fr.h / 2;
      hx.forEach((c) => {
        svg.rect(X(c - 90), Z(zc + 6), 180 * sc2, 12 * sc2, { fill: '#8d949b', sw: 0.8 });
        [-80, 80].forEach((d) => svg.circle(X(c + d), Z(zc), 2.2, { fill: '#333' }));
      });
    });
    dim(svg, X(0), Z(kast.fLow.h), X(0), Z(0), 30, String(kast.fLow.h));
    dim(svg, X(0), Z(kast.H), X(0), Z(kast.fUp.z0), 30, String(kast.fUp.h));
    dim(svg, X(0), Z(kast.H), X(0), Z(0), 62, kast.H + ' (kast)');
    dim(svg, X(OX0), Z(OZ1), X(OX0), Z(OZ0), 94, IN.H + ' (inbouwruimte)');
    dim(svg, X(0), Z(0), X(kast.W), Z(0), 28, kast.W + ' (kast en voorpanelen)');
    dim(svg, X(OX0), Z(OZ0), X(OX1), Z(OZ0), 56, IN.B + ' (inbouwruimte)');
    dim(svg, X(0), Z(kast.H), X(hx[0]), Z(kast.H), -26, fmt(kast.W / 4));
    dim(svg, X(hx[0]), Z(kast.H), X(hx[1]), Z(kast.H), -26, fmt(kast.W / 2));
    dim(svg, X(hx[1]), Z(kast.H), X(kast.W), Z(kast.H), -26, fmt(kast.W / 4));
    dim(svg, X(kast.W), Z(kast.fLow.h / 2), X(kast.W), Z(0), -22, fmt(kast.fLow.h / 2));
    dim(svg, X(kast.W), Z(kast.fUp.z0 + kast.fUp.h / 2), X(kast.W), Z(kast.fUp.z0), -22, fmt(kast.fUp.h / 2));
    svg.text(X(kast.W / 2), Z(kast.fLow.h / 2) + 30, 'onderste lade', { size: 14, halo: false });
    svg.text(X(kast.W / 2), Z(kast.fUp.z0 + kast.fUp.h / 2) + 30, 'bovenste lade', { size: 14, halo: false });
    svg.text(X(kast.W) + 12, Z(kast.fLow.h) - 4, '3 mm voeg', { anchor: 'start', size: 11, halo: false });

    const ZS = 75; // doorsnedehoogte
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
    svg.rect(X(0), Y(0), DIKTE * sc2, dBack * sc2, h);
    svg.rect(X(kast.W - DIKTE), Y(0), DIKTE * sc2, dBack * sc2, h);
    svg.rect(X(0), Y(dBack), kast.W * sc2, PHk * sc2, h);
    svg.rect(X(0), Y(-18), kast.W * sc2, 18 * sc2, { fill: COL.front, sw: 1 });
    const b = kast.low,
      bx0 = DIKTE + kast.clr;
    svg.rect(X(bx0), Y(0), DIKTE * sc2, b.D * sc2, h);
    svg.rect(X(bx0 + kast.boxW - DIKTE), Y(0), DIKTE * sc2, b.D * sc2, h);
    svg.rect(X(bx0 + DIKTE), Y(0), (kast.boxW - 2 * DIKTE) * sc2, DIKTE * sc2, h);
    svg.rect(X(bx0 + DIKTE), Y(b.D - DIKTE), (kast.boxW - 2 * DIKTE) * sc2, DIKTE * sc2, h);
    svg.rect(X(DIKTE), Y(0), kast.clr * sc2, b.D * sc2, { fill: '#999', sw: 0.6 });
    svg.rect(X(kast.W - DIKTE - kast.clr), Y(0), kast.clr * sc2, b.D * sc2, { fill: '#999', sw: 0.6 });
    svg.text(
      X(kast.W / 2),
      Y(300),
      'ladebak onderste lade (binnenmaat ' + (kast.boxW - 2 * DIKTE) + ' × ' + (b.D - 2 * DIKTE) + ')',
      {
        size: 14,
        halo: false,
      },
    );
    const yb = Y(dRoof);
    dim(svg, X(0), yb, X(kast.W), yb, 22, String(kast.W));
    dim(svg, X(DIKTE), yb, X(kast.W - DIKTE), yb, 46, kast.inW + ' (binnenmaat kast)');
    dim(
      svg,
      X(bx0),
      yb,
      X(bx0 + kast.boxW),
      yb,
      70,
      kast.boxW + ' (ladebak, ' + fmt(kast.clr) + ' mm speling per zijde voor geleider)',
    );
    dim(svg, X(OX0), yb, X(OX1), yb, 94, String(IN.B));
    const xr = X(OX1);
    dim(svg, xr, Y(0), xr, Y(b.D), -22, b.D + ' (ladebak = geleiderlengte)');
    dim(svg, xr, Y(0), xr, Y(dBack), -50, fmt(dBack) + ' (zijwand op deze hoogte)');
    dim(svg, xr, Y(-18), xr, Y(dRoof), -78, fmt(dRoof + 18) + ' (inbouwruimte op deze hoogte)');
    const nt = [
      'SPELING EN MATEN',
      'Inbouwruimte B ' + IN.B + ' − 2 × 2 mm speling = kast ' + kast.W,
      'Kast ' + kast.W + ' − 2 × 18 mm zijwand = binnenbreedte ' + kast.inW,
      kast.inW + ' − 2 × ' + kast.clr + ' mm (geleider, ' + fmt(kast.clr) + ' mm per zijde) = ladebak ' + kast.boxW,
      'Inbouwruimte H ' + IN.H + ' − 2 mm = kast ' + kast.H + ' (18+' + kast.compLow + '+18+' + kast.compUp + '+18)',
      'Plafond: ' + VLAK + ' mm vlak, dan ' + fmt(ANG) + '° schuin naar de vloer (' + IN.D + ' mm)',
      'Achterwand schuin, 3 mm onder het plafond; ' + PHk + ' mm dik in doorsnede',
      'Zijwanden: ' + Math.round(yi(0)) + ' diep onder, ' + Math.round(yi(kast.H)) + ' diep boven',
      'Ladebak onder: ' +
        kast.low.D +
        ' diep, achterkant ' +
        kast.low.hb +
        ' hoog; boven: ' +
        kast.up.D +
        ' diep, ' +
        kast.up.hb +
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
