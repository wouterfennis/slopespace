'use strict';
const { dim, chain, callout } = require('../svg');
const { COL } = require('../page');
const { THICKNESS_9, GROOVE_DEPTH, GROOVE_OFFSET, BOTTOM_RISE, SCREW_PITCH } = require('../constants');

module.exports = function ({ cfg, model, addPage, t }) {
  const { fmt } = t;
  const {
    THICKNESS,
    BEVEL,
    slope,
    yi,
    cabinet,
    hx,
    boxFrontU,
    rowsAt,
    jointZ,
    crow,
    backLen,
    part,
    parts,
    hasTop,
    hasBattens,
  } = model;

  // ================= parts =================
  function pdef(id) {
    const p = part(id);
    const o = { holes: [], dash: [], notes: [], extra: [], chU: null, chV: null, vLeft: true };
    const H = (u, v, r, extra) => o.holes.push({ u, v, r, ...extra });
    if (id === 'sideWall') {
      o.poly = p.poly;
      jointZ.forEach((zm) => rowsAt(zm).forEach((u) => H(u, cabinet.H - zm, 2.75)));
      o.dash.push({
        u: 0,
        v: cabinet.H - cabinet.low.zt,
        w: cabinet.low.D,
        h: 45,
        label: t('parts.label.lowerSlide', { lowerSlideZ: cabinet.low.zs }),
        col: '#c0392b',
      });
      o.dash.push({
        u: 0,
        v: cabinet.H - cabinet.up.zt,
        w: cabinet.up.D,
        h: 45,
        label: t('parts.label.upperSlide', { upperSlideZ: cabinet.up.zs }),
        col: '#c0392b',
      });
      [
        ...(hasTop ? [[cabinet.H - THICKNESS, yi(cabinet.H)]] : []),
        [cabinet.shelf0, yi(cabinet.shelf1)],
        [0, yi(18)],
      ].forEach(([z0, w]) => o.dash.push({ u: 0, v: cabinet.H - z0 - 18, w, h: 18, col: '#555' }));
      o.chV = [
        0,
        18,
        cabinet.H - cabinet.shelf1,
        cabinet.H - cabinet.shelf0,
        ...(hasTop ? [cabinet.H - THICKNESS] : []),
        cabinet.H,
      ];
      o.vLeft = false;
      o.extra = [{ a: [0, 0], b: [yi(cabinet.H), 0], off: -26, label: fmt(yi(cabinet.H)) }];
      o.notes = [
        t('parts.sideWall.holes'),
        t(hasTop ? 'parts.sideWall.rows' : 'parts.sideWall.rowsNoTop', {
          bottomRows: rowsAt(9).length,
          dividerRows: rowsAt((cabinet.shelf0 + cabinet.shelf1) / 2).length,
          topRows: hasTop ? rowsAt(cabinet.H - 9).length : 0,
        }),
        t('parts.sideWall.front', { cabinetHeight: cabinet.H }),
        t('parts.sideWall.dotted'),
        t('parts.mirrored'),
      ];
    }
    if (id === 'top' || id === 'base' || id === 'divider') {
      const zm = id === 'top' ? cabinet.H - 9 : id === 'base' ? 9 : (cabinet.shelf0 + cabinet.shelf1) / 2;
      rowsAt(zm).forEach((v) => {
        H(0, v, 1.75);
        H(p.L, v, 1.75);
      });
      o.chV = [0, ...rowsAt(zm), p.W];
      o.vLeft = true;
      o.notes = [
        t('parts.shelf.holes'),
        t('parts.shelf.positions'),
        t('parts.shelf.front'),
        t('parts.shelf.bevel', { bevel: fmt(BEVEL) }),
      ];
      if (id === 'divider') o.notes.push(t('parts.divider.height', { dividerZ: cabinet.shelf0 }));
    }
    if (id === 'frontPanelLower' || id === 'frontPanelUpper') {
      const fr = id === 'frontPanelLower' ? cabinet.fLow : cabinet.fUp,
        d = id === 'frontPanelLower' ? cabinet.low : cabinet.up;
      const top = fr.z0 + fr.h - (d.z + d.to),
        bot = d.z - fr.z0;
      hx.forEach((c) => [-80, 80].forEach((dd) => H(c + dd, p.W / 2, 2.25)));
      o.dash.push({
        u: THICKNESS + cabinet.clr,
        v: top,
        w: cabinet.boxW,
        h: d.to,
        label: t('parts.label.boxBehind'),
        col: '#c0392b',
      });
      const vm = fr.z0 + fr.h - (d.zs + d.Hf / 2);
      boxFrontU.forEach((u) => H(2 * THICKNESS + cabinet.clr + u, vm, 1.5, { cross: true }));
      o.chU = [0, hx[0] - 80, hx[0] + 80, hx[1] - 80, hx[1] + 80, cabinet.W];
      o.chV = [0, top, p.W - bot, p.W];
      o.vLeft = true;
      o.notes = [
        t('parts.front.handleHoles'),
        t('parts.front.centres', { handleX0: fmt(hx[0]), handleX1: fmt(hx[1]) }),
        t('parts.front.crosses'),
        t('parts.front.offset', { bot }),
      ];
    }
    if (id === 'drawerSideLower' || id === 'drawerSideUpper') {
      const d = id === 'drawerSideLower' ? cabinet.low : cabinet.up;
      o.poly = p.poly;
      crow(d.Hf).forEach((h) => H(9, d.Hf - h, 2.25));
      crow(d.hbBack).forEach((h) => H(d.D - 9, d.Hf - BOTTOM_RISE - h, 2.25)); // into the back panel (on the bottom)
      o.dash.push({
        u: 0,
        v: d.Hf - BOTTOM_RISE,
        w: d.D,
        h: THICKNESS_9,
        col: '#2c7',
      });
      o.dash.push({
        u: 0,
        v: d.Hf - 45,
        w: d.D,
        h: 45,
        label: t('parts.label.slideOutside'),
        col: '#c0392b',
      });
      o.chU = [0, d.u1, d.D];
      o.extra = [{ a: [d.D, d.Hf - d.hb], b: [d.D, d.Hf], off: -28, label: String(d.hb) }];
      o.vLeft = true;
      o.chV = null;
      o.notes = [
        t('parts.drawerSide.holes'),
        t('parts.drawerSide.corners'),
        `(0;0) (${d.D};0) (${d.D};${d.hb}) (${fmt(d.u1)};${d.Hf}) (0;${d.Hf})`,
        t('parts.drawerSide.slope'),
        t('parts.label.groove', { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET }),
        t('parts.drawerSide.mirrored'),
      ];
    }
    if (
      id === 'drawerFrontLower' ||
      id === 'drawerFrontUpper' ||
      id === 'drawerBackLower' ||
      id === 'drawerBackUpper'
    ) {
      const front = id === 'drawerFrontLower' || id === 'drawerFrontUpper';
      crow(p.W).forEach((v) => {
        H(0, v, 1.5);
        H(p.L, v, 1.5);
      });
      if (front) {
        boxFrontU.forEach((u) => H(u, p.W / 2, 2));
        o.dash.push({
          u: 0,
          v: p.W - BOTTOM_RISE,
          w: p.L,
          h: THICKNESS_9,
          col: '#2c7',
        });
      }
      o.chV = [0, ...crow(p.W), p.W];
      o.vLeft = true;
      o.chU = front ? [0, ...boxFrontU, p.L] : null;
      o.notes = [
        t('parts.drawerPanel.holes'),
        front ? t('parts.drawerPanel.frontHoles') : t('parts.drawerPanel.noFrontHoles'),
        ...(front ? [t('parts.label.groove', { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET })] : []),
      ];
    }
    if (id === 'drawerBottomLower' || id === 'drawerBottomUpper') {
      const d = id === 'drawerBottomLower' ? cabinet.low : cabinet.up;
      // Screws only along the rear edge, from below into the back panel (the other three sides sit in grooves).
      const inner = p.L - 2 * GROOVE_DEPTH;
      const nx = Math.round(inner / SCREW_PITCH);
      for (let i = 0; i < nx; i++) H(GROOVE_DEPTH + ((i + 0.5) * inner) / nx, p.W - 9, 2);
      o.dash.push({ u: 0, v: 0, w: GROOVE_DEPTH, h: p.W, col: '#2c7' }); // tongue in the groove, left
      o.dash.push({ u: p.L - GROOVE_DEPTH, v: 0, w: GROOVE_DEPTH, h: p.W, col: '#2c7' }); // right
      d.batt.forEach((c) => {
        o.dash.push({ u: THICKNESS, v: c - 9, w: p.L - 2 * THICKNESS, h: 18, col: '#555' });
        boxFrontU.forEach((u) => H(THICKNESS + u, c, 2));
      });
      o.chV = [0, ...d.batt, p.W];
      o.vLeft = true;
      o.notes = [
        t('parts.drawerBottom.screws'),
        ...(hasBattens
          ? [t('parts.drawerBottom.battens', { battPositions: d.batt.join(' ' + t('common.and') + ' ') })]
          : []),
        t('parts.drawerBottom.tongue', { depth: GROOVE_DEPTH }),
        t('parts.drawerBottom.front'),
      ];
    }
    if (id === 'backPanel') {
      const pitch = (len) => {
        const k = Math.round(len / 150);
        return Array.from({ length: k }, (_, i) => ((i + 0.5) * len) / k);
      };
      const f = Math.hypot(1, slope),
        LS = backLen;
      const bands = [
        [0, 18 * f],
        [(cabinet.H - cabinet.shelf1) * f, (cabinet.H - cabinet.shelf0) * f],
        [LS - 18 * f, LS],
      ];
      bands.forEach(([a, b]) => {
        o.dash.push({ u: 0, v: a, w: p.L, h: b - a, col: '#555' });
        pitch(p.L).forEach((u) => H(u, (a + b) / 2, 1.5));
      });
      o.dash.push({ u: 0, v: 0, w: 18, h: p.W, col: '#555' });
      pitch(LS).forEach((v) => H(9, v, 1.5));
      o.chV = [0, bands[0][1], bands[1][0], bands[1][1], bands[2][0], p.W].map((v) => Math.round(v * 10) / 10);
      o.vLeft = false;
      o.notes = [
        t('parts.back.holes'),
        t('parts.back.half'),
        t('parts.back.dotted'),
        t('parts.back.top'),
        t('parts.back.seam'),
      ];
    }
    if (id === 'batten') {
      boxFrontU.forEach((u) => H(u, 20, 1.2));
      o.chU = [0, ...boxFrontU, p.L];
      o.notes = [t('parts.batten.glue'), t('parts.batten.through'), t('parts.batten.edge'), t('parts.batten.count')];
    }
    return o;
  }
  function drawPart(svg, ox, oy, p, maxW, maxH) {
    const d = pdef(p.id);
    const sc = Math.min(maxW / p.L, maxH / p.W, 1.0);
    const X = (u) => ox + u * sc,
      Y = (v) => oy + v * sc;
    if (d.poly)
      svg.poly(
        d.poly.map((q) => [X(q[0]), Y(q[1])]),
        { fill: COL.ply, sw: 1.6 },
      );
    else svg.rect(X(0), Y(0), p.L * sc, p.W * sc, { fill: p.t === 9 ? COL.back : COL.ply, sw: 1.6 });
    d.dash.forEach((r) => {
      svg.rect(X(r.u), Y(r.v), r.w * sc, r.h * sc, { dash: '6,4', stroke: r.col || '#555', sw: 1 });
      if (r.label)
        svg.text(X(r.u) + 6, Y(r.v) - 4, r.label, { anchor: 'start', size: 11, fill: r.col || '#555', halo: false });
    });
    d.holes.forEach((h) => {
      if (h.cross) {
        svg.line(X(h.u) - 4, Y(h.v), X(h.u) + 4, Y(h.v), { sw: 1 });
        svg.line(X(h.u), Y(h.v) - 4, X(h.u), Y(h.v) + 4, { sw: 1 });
      } else svg.circle(X(h.u), Y(h.v), Math.max(2.4, h.r * sc), { fill: '#fff', sw: 1 });
    });
    dim(svg, X(0), Y(p.W), X(p.L), Y(p.W), d.chU ? 54 : 26, fmt(p.L));
    if (d.chU) chain(svg, d.chU, 26, X, Y, true, Y(p.W), { size: 10 });
    dim(svg, X(p.L), Y(0), X(p.L), Y(p.W), -28, fmt(p.W));
    if (d.chV) {
      if (d.vLeft) chain(svg, d.chV, 28, X, Y, false, X(0), { size: 10 });
      else chain(svg, d.chV, -62, X, Y, false, X(p.L), { size: 10 });
    }
    d.extra.forEach((e) => dim(svg, X(e.a[0]), Y(e.a[1]), X(e.b[0]), Y(e.b[1]), e.off, e.label, { size: 10 }));
    return { d, sc };
  }
  const partPages = Array.from({ length: Math.ceil(parts.length / 3) }, (_, i) =>
    parts.slice(i * 3, i * 3 + 3).map((p) => p.id),
  );
  partPages.forEach((grp, gi) => {
    addPage(t('parts.title', { page: gi + 1, pageCount: partPages.length }), t('parts.scale'), (svg) => {
      let y = 70;
      grp.forEach((id) => {
        const p = part(id);
        const r = drawPart(svg, 110, y + 6, p, 760, 200);
        const tx = 1030;
        callout(svg, [tx, y + 16], p.n);
        svg.text(tx + 20, y + 21, p.name, { anchor: 'start', size: 17, weight: 'bold', halo: false });
        svg.text(tx, y + 50, t('parts.info.quantity', { quantity: p.qty, material: p.mat }), {
          anchor: 'start',
          size: 14,
          halo: false,
        });
        const bbox = p.poly ? t('parts.info.boundingBox') : '';
        svg.text(tx, y + 72, t('parts.info.size', { length: fmt(p.L), width: fmt(p.W), thickness: p.t, bbox }), {
          anchor: 'start',
          size: 14,
          halo: false,
        });
        r.d.notes
          .filter(Boolean)
          .forEach((l, i) => svg.text(tx, y + 100 + i * 20, '• ' + l, { anchor: 'start', size: 13, halo: false }));
        y += 310;
      });
    });
  });
};
