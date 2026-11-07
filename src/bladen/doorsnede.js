'use strict';
const { dim } = require('../svg');
const { fmt } = require('../util');
const { COL } = require('../pagina');

module.exports = function ({ cfg, model, addPage }) {
  const { IN, VLAK } = cfg;
  const { DIKTE, DIKTE_9, ANG, OZ0, OYF, OYT, OZ1, yo, yi, kast } = model;

  // ================= PAGE 3: zijdoorsnede =================
  addPage('Zijdoorsnede (profiel)', '1:1,2', (svg) => {
    const s = Math.min(0.8, 680 / (OYF + 18), 600 / (OZ1 - OZ0)),
      ox = 60,
      oy = 150;
    const Y = (y) => ox + (y + 18) * s,
      Z = (z) => oy + (OZ1 - z) * s;
    const pp = (pts) => pts.map((p) => [Y(p[0]), Z(p[1])]);
    const hch = { fill: 'url(#hatch)', sw: 1 };
    svg.text(ox, 50, 'DOORSNEDE A-A (verticaal, midden kast)', {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    svg.poly(
      pp([
        [-18, OZ0],
        [OYF, OZ0],
        [OYT, OZ1],
        [-18, OZ1],
      ]),
      { dash: '8,5', stroke: '#888' },
    );
    svg.text(Y(yi(250) - 30), Z(250) - 50, 'plafond (schuin ' + fmt(ANG) + '°)', {
      size: 13,
      fill: '#777',
      rot: -ANG,
      halo: false,
    });
    [
      [0, DIKTE],
      [kast.shelf0, kast.shelf1],
      [kast.H - DIKTE, kast.H],
    ].forEach(([z0, z1]) =>
      svg.poly(
        pp([
          [0, z0],
          [yi(z0), z0],
          [yi(z1), z1],
          [0, z1],
        ]),
        hch,
      ),
    );
    svg.poly(
      pp([
        [yi(0), 0],
        [yo(0), 0],
        [yo(kast.H), kast.H],
        [yi(kast.H), kast.H],
      ]),
      hch,
    );
    [kast.fLow, kast.fUp].forEach((fr) => svg.rect(Y(-18), Z(fr.z0 + fr.h), 18 * s, fr.h * s, { fill: COL.front }));
    [kast.low, kast.up].forEach((d) => {
      const zs = d.zs;
      svg.rect(Y(0), Z(zs), d.D * s, DIKTE_9 * s, hch); // bodem
      svg.rect(Y(0), Z(zs + d.Hf), DIKTE * s, d.Hf * s, hch); // voorpaneel
      svg.rect(Y(d.D - DIKTE), Z(zs + d.hb), DIKTE * s, d.hb * s, hch); // achterpaneel
      d.batt.forEach((c) => svg.rect(Y(c - 9), Z(zs + 40), 18 * s, 40 * s, hch));
      svg.poly(
        pp([
          [0, zs],
          [d.D, zs],
          [d.D, zs + d.hb],
          [d.u1, zs + d.Hf],
          [0, zs + d.Hf],
        ]),
        { stroke: '#555', sw: 0.8 },
      );
      svg.rect(Y(0), Z(zs + 45), d.D * s, 45 * s, { dash: '5,3', stroke: '#c0392b', sw: 0.9 });
    });
    svg.text(Y(200), Z(kast.low.zs + 150) + 4, 'ladebak onder', { size: 14, halo: false });
    svg.text(Y(120), Z(kast.up.zs + 220) + 4, 'ladebak boven', { size: 14, halo: false });
    svg.text(Y(kast.low.D / 2), Z(kast.low.zs + 45) + 15, 'geleider ' + kast.low.D, {
      size: 11,
      fill: '#c0392b',
      halo: false,
    });
    svg.text(Y(kast.up.D / 2), Z(kast.up.zs + 45) + 15, 'geleider ' + kast.up.D, {
      size: 11,
      fill: '#c0392b',
      halo: false,
    });
    // geleidelijnen + maatketen rechts
    const xr = Y(OYF + 18);
    [DIKTE, kast.shelf0, kast.shelf1, kast.H - DIKTE].forEach((z) =>
      svg.line(Y(yo(z)) + 4, Z(z), xr, Z(z), { stroke: '#bbb', sw: 0.6, dash: '3,3' }),
    );
    dim(svg, xr, Z(kast.H), xr, Z(kast.H - DIKTE), -26, '18');
    dim(svg, xr, Z(kast.H - DIKTE), xr, Z(kast.shelf1), -26, String(kast.compUp));
    dim(svg, xr, Z(kast.shelf1), xr, Z(kast.shelf0), -26, '18');
    dim(svg, xr, Z(kast.shelf0), xr, Z(DIKTE), -26, String(kast.compLow));
    dim(svg, xr, Z(DIKTE), xr, Z(0), -26, '18');
    dim(svg, xr, Z(kast.H), xr, Z(0), -58, String(kast.H));
    const xl = Y(-18);
    dim(svg, xl, Z(kast.H), xl, Z(kast.fUp.z0), 30, String(kast.fUp.h));
    dim(svg, xl, Z(kast.fLow.h), xl, Z(0), 30, String(kast.fLow.h));
    dim(svg, xl, Z(kast.fUp.z0), xl, Z(kast.fLow.h), 30, '3', { arrow: 4 });
    const zb = Z(OZ0);
    dim(svg, Y(0), zb, Y(kast.low.D), zb, 24, kast.low.D + ' (geleider onder)');
    dim(svg, Y(0), zb, Y(yi(0)), zb, 50, Math.round(yi(0)) + ' (zijwand onderkant)');
    dim(svg, Y(-18), zb, Y(OYF), zb, 76, String(IN.D));
    const zt = Z(OZ1);
    dim(svg, Y(-18), zt, Y(OYT), zt, -22, VLAK + ' (vlak plafond)');
    dim(svg, Y(0), zt, Y(yi(kast.H)), zt, -48, Math.round(yi(kast.H)) + ' (zijwand bovenkant)');
    // ladehoogtes
    svg.text(Y(kast.up.D + 24), Z(kast.up.zs + kast.up.hb + 14), 'achterkant ' + kast.up.hb, {
      size: 11,
      anchor: 'start',
      halo: false,
    });
    svg.text(Y(kast.low.D + 3), Z(kast.low.zs + kast.low.hb + 14), 'achterkant ' + kast.low.hb, {
      size: 11,
      anchor: 'start',
      halo: false,
    });

    // Detail A
    const ds = 5,
      dx0 = 960,
      dy0 = 160;
    const Xd = (x) => dx0 + (x + 4) * ds,
      Yd = (y) => dy0 + (y + 22) * ds;
    svg.text(dx0, dy0 - 52, 'DETAIL A: linker voorhoek, bovenaanzicht (geleider)', {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    const rr = (x0, y0, x1, y1, o) => svg.rect(Xd(x0), Yd(y0), (x1 - x0) * ds, (y1 - y0) * ds, o);
    rr(-4, -22, -2, 100, { fill: '#bbb', sw: 0.8 });
    svg.text(Xd(-3), Yd(-26), 'wand', { size: 11, halo: false });
    rr(0, 0, 18, 100, hch);
    rr(18, 0, 18 + kast.clr, 100, { fill: '#aab', sw: 1 });
    rr(18 + kast.clr, 0, 36 + kast.clr, 100, hch);
    rr(36 + kast.clr, 0, 120, 18, hch);
    rr(0, -18, 120, 0, { fill: COL.front, sw: 1.2 });
    svg.text(Xd(60), Yd(-8) + 4, 'voorpaneel 18', { size: 12, halo: false });
    svg.text(Xd(85), Yd(9) + 4, 'ladevoorkant 18', { size: 12, halo: false });
    svg.text(Xd(9), Yd(60), 'zijwand', { size: 12, rot: -90, halo: false });
    svg.text(Xd(40), Yd(60), 'ladezijde', { size: 12, rot: -90, halo: false });
    svg.text(Xd(18 + kast.clr / 2), Yd(60), 'geleider', { size: 11, rot: -90, halo: false });
    const yt = Yd(100);
    dim(svg, Xd(-2), yt, Xd(0), yt, 22, '2', { arrow: 4 });
    dim(svg, Xd(0), yt, Xd(18), yt, 22, '18');
    dim(svg, Xd(18), yt, Xd(18 + kast.clr), yt, 22, String(kast.clr));
    dim(svg, Xd(18 + kast.clr), yt, Xd(36 + kast.clr), yt, 22, '18');
    dim(svg, Xd(0), yt, Xd(18 + kast.clr), yt, 52, 18 + kast.clr + ' (kast → ladebak)');
    dim(svg, Xd(120), Yd(-18), Xd(120), Yd(0), -22, '18');
    [
      'Ruimte voor geleider: ' + fmt(kast.clr) + ' mm per zijde.',
      'Voorkant geleider en ladebak liggen gelijk met voorkant kast.',
      'Onderkant geleider = onderkant ladezijde (op de ladebodem).',
    ].forEach((l, i) => svg.text(dx0, 880 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
  });
};
