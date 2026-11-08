'use strict';
const { dim } = require('../svg');
const { COL } = require('../page');
const { GROOVE_DEPTH, BOTTOM_RISE, FRONT_THICKNESS } = require('../constants');

module.exports = function ({ cfg, model, addPage, t }) {
  const { fmt } = t;
  const { IN, FLAT_DEPTH } = cfg;
  const { THICKNESS, THICKNESS_9, ANG, OZ0, OYF, OYT, OZ1, yo, yi, cabinet, hasTop } = model;

  // ================= PAGE 3: side section =================
  addPage(t('section.title'), '1:1,2', (svg) => {
    const s = Math.min(0.8, 680 / (OYF + FRONT_THICKNESS), 600 / (OZ1 - OZ0)),
      ox = 60,
      oy = 150;
    const Y = (y) => ox + (y + FRONT_THICKNESS) * s,
      Z = (z) => oy + (OZ1 - z) * s;
    const pp = (pts) => pts.map((p) => [Y(p[0]), Z(p[1])]);
    const hch = { fill: 'url(#hatch)', sw: 1 };
    svg.text(ox, 50, t('section.heading'), {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    svg.poly(
      pp([
        [-FRONT_THICKNESS, OZ0],
        [OYF, OZ0],
        [OYT, OZ1],
        [-FRONT_THICKNESS, OZ1],
      ]),
      { dash: '8,5', stroke: '#888' },
    );
    svg.text(Y(yi(250) - 30), Z(250) - 50, t('section.label.ceiling', { angle: fmt(ANG) }), {
      size: 13,
      fill: '#777',
      rot: -ANG,
      halo: false,
    });
    [[0, THICKNESS], [cabinet.shelf0, cabinet.shelf1], ...(hasTop ? [[cabinet.H - THICKNESS, cabinet.H]] : [])].forEach(
      ([z0, z1]) =>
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
        [yo(cabinet.H), cabinet.H],
        [yi(cabinet.H), cabinet.H],
      ]),
      hch,
    );
    [cabinet.fLow, cabinet.fUp].forEach((fr) =>
      svg.rect(Y(-FRONT_THICKNESS), Z(fr.z0 + fr.h), FRONT_THICKNESS * s, fr.h * s, { fill: COL.front }),
    );
    [cabinet.low, cabinet.up].forEach((d) => {
      const zs = d.zs;
      // bottom: in the grooves of the front panel, the back panel (and the sides)
      svg.rect(
        Y(THICKNESS - GROOVE_DEPTH),
        Z(zs + BOTTOM_RISE),
        (d.D - 2 * (THICKNESS - GROOVE_DEPTH)) * s,
        THICKNESS_9 * s,
        hch,
      );
      svg.rect(Y(0), Z(zs + d.Hf), THICKNESS * s, d.Hf * s, hch); // front panel
      svg.rect(Y(d.D - THICKNESS), Z(zs + d.hb), THICKNESS * s, d.hb * s, hch); // back panel
      d.batt.forEach((c) => svg.rect(Y(c - 9), Z(zs + BOTTOM_RISE + 40), 18 * s, 40 * s, hch));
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
    svg.text(Y(200), Z(cabinet.low.zs + 150) + 4, t('section.label.lowerBox'), { size: 14, halo: false });
    svg.text(Y(120), Z(cabinet.up.zs + 220) + 4, t('section.label.upperBox'), { size: 14, halo: false });
    svg.text(
      Y(cabinet.low.D / 2),
      Z(cabinet.low.zs + 45) + 15,
      t('section.label.lowerSlide', { lowerSlideLength: cabinet.low.D }),
      {
        size: 11,
        fill: '#c0392b',
        halo: false,
      },
    );
    svg.text(
      Y(cabinet.up.D / 2),
      Z(cabinet.up.zs + 45) + 15,
      t('section.label.upperSlide', { upperSlideLength: cabinet.up.D }),
      {
        size: 11,
        fill: '#c0392b',
        halo: false,
      },
    );
    // slide lines + dimension chain on the right
    const xr = Y(OYF + FRONT_THICKNESS);
    [THICKNESS, cabinet.shelf0, cabinet.shelf1, hasTop ? cabinet.H - THICKNESS : cabinet.H].forEach((z) =>
      svg.line(Y(yo(z)) + 4, Z(z), xr, Z(z), { stroke: '#bbb', sw: 0.6, dash: '3,3' }),
    );
    const zCeil = hasTop ? cabinet.H - THICKNESS : cabinet.H;
    if (hasTop) dim(svg, xr, Z(cabinet.H), xr, Z(zCeil), -26, '18');
    dim(svg, xr, Z(zCeil), xr, Z(cabinet.shelf1), -26, String(cabinet.compUp));
    dim(svg, xr, Z(cabinet.shelf1), xr, Z(cabinet.shelf0), -26, '18');
    dim(svg, xr, Z(cabinet.shelf0), xr, Z(THICKNESS), -26, String(cabinet.compLow));
    dim(svg, xr, Z(THICKNESS), xr, Z(0), -26, '18');
    dim(svg, xr, Z(cabinet.H), xr, Z(0), -58, String(cabinet.H));
    const xl = Y(-FRONT_THICKNESS);
    dim(svg, xl, Z(cabinet.H), xl, Z(cabinet.fUp.z0), 30, String(cabinet.fUp.h));
    dim(svg, xl, Z(cabinet.fLow.h), xl, Z(0), 30, String(cabinet.fLow.h));
    dim(svg, xl, Z(cabinet.fUp.z0), xl, Z(cabinet.fLow.h), 30, '3', { arrow: 4 });
    const zb = Z(OZ0);
    dim(svg, Y(0), zb, Y(cabinet.low.D), zb, 24, t('section.dim.lowerSlide', { lowerSlideLength: cabinet.low.D }));
    dim(svg, Y(0), zb, Y(yi(0)), zb, 50, t('section.dim.sideBottom', { sideDepthLower: Math.round(yi(0)) }));
    dim(svg, Y(-FRONT_THICKNESS), zb, Y(OYF), zb, 76, String(IN.D));
    const zt = Z(OZ1);
    if (hasTop)
      dim(svg, Y(-FRONT_THICKNESS), zt, Y(OYT), zt, -22, t('section.dim.flatCeiling', { flatDepth: FLAT_DEPTH }));
    dim(
      svg,
      Y(0),
      zt,
      Y(yi(cabinet.H)),
      zt,
      -48,
      t('section.dim.sideTop', { sideDepthUpper: Math.round(yi(cabinet.H)) }),
    );
    // drawer heights
    svg.text(
      Y(cabinet.up.D + 24),
      Z(cabinet.up.zs + cabinet.up.hb + 14),
      t('section.label.upperBack', { upperBackHeight: cabinet.up.hb }),
      {
        size: 11,
        anchor: 'start',
        halo: false,
      },
    );
    svg.text(
      Y(cabinet.low.D + 3),
      Z(cabinet.low.zs + cabinet.low.hb + 14),
      t('section.label.lowerBack', { lowerBackHeight: cabinet.low.hb }),
      {
        size: 11,
        anchor: 'start',
        halo: false,
      },
    );

    // Detail A
    const ds = 5,
      dx0 = 960,
      dy0 = 160;
    const Xd = (x) => dx0 + (x + 4) * ds,
      Yd = (y) => dy0 + (y + 22) * ds;
    svg.text(dx0, dy0 - 52, t('section.detail.heading'), {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    const rr = (x0, y0, x1, y1, o) => svg.rect(Xd(x0), Yd(y0), (x1 - x0) * ds, (y1 - y0) * ds, o);
    rr(-4, -22, -2, 100, { fill: '#bbb', sw: 0.8 });
    svg.text(Xd(-3), Yd(-26), t('section.detail.wall'), { size: 11, halo: false });
    rr(0, 0, 18, 100, hch);
    rr(18, 0, 18 + cabinet.clr, 100, { fill: '#aab', sw: 1 });
    rr(18 + cabinet.clr, 0, 36 + cabinet.clr, 100, hch);
    rr(36 + cabinet.clr, 0, 120, 18, hch);
    rr(0, -FRONT_THICKNESS, 120, 0, { fill: COL.front, sw: 1.2 });
    svg.text(Xd(60), Yd(-FRONT_THICKNESS / 2) + 4, t('section.detail.frontPanel'), { size: 12, halo: false });
    svg.text(Xd(85), Yd(9) + 4, t('section.detail.drawerFront'), { size: 12, halo: false });
    svg.text(Xd(9), Yd(60), t('section.detail.sideWall'), { size: 12, rot: -90, halo: false });
    svg.text(Xd(40), Yd(60), t('section.detail.drawerSide'), { size: 12, rot: -90, halo: false });
    svg.text(Xd(18 + cabinet.clr / 2), Yd(60), t('section.detail.slide'), { size: 11, rot: -90, halo: false });
    const yt = Yd(100);
    dim(svg, Xd(-2), yt, Xd(0), yt, 22, '2', { arrow: 4 });
    dim(svg, Xd(0), yt, Xd(18), yt, 22, '18');
    dim(svg, Xd(18), yt, Xd(18 + cabinet.clr), yt, 22, String(cabinet.clr));
    dim(svg, Xd(18 + cabinet.clr), yt, Xd(36 + cabinet.clr), yt, 22, '18');
    dim(svg, Xd(0), yt, Xd(18 + cabinet.clr), yt, 52, t('section.dim.cabinetToBox', { frontToBox: 18 + cabinet.clr }));
    dim(svg, Xd(120), Yd(-FRONT_THICKNESS), Xd(120), Yd(0), -22, String(FRONT_THICKNESS));
    [
      t('section.note.clearance', { clearance: fmt(cabinet.clr) }),
      t('section.note.front'),
      t('section.note.bottom'),
    ].forEach((l, i) => svg.text(dx0, 880 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
  });
};
