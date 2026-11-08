'use strict';
const { createTranslator } = require('./i18n');

// ================= svg helpers =================
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
class Svg {
  static n = 0;
  constructor(w, h, fmt = createTranslator().fmt) {
    this.fmt = fmt;
    this.w = w;
    this.h = h;
    this.e = [];
    this.id = ++Svg.n;
  }
  raw(s) {
    this.e.push(s);
  }
  st(o) {
    const stroke = o.stroke === undefined ? '#111' : o.stroke;
    return (
      `stroke="${stroke}" stroke-width="${o.sw || 1}" fill="${o.fill || 'none'}"` +
      (o.dash ? ` stroke-dasharray="${o.dash}"` : '') +
      ' stroke-linejoin="round"'
    );
  }
  line(x1, y1, x2, y2, o = {}) {
    this.raw(
      `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" ${this.st(o)}/>`,
    );
  }
  rect(x, y, w, h, o = {}) {
    this.raw(
      `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" ${this.st(o)}/>`,
    );
  }
  poly(pts, o = {}) {
    this.raw(`<polygon points="${pts.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ')}" ${this.st(o)}/>`);
  }
  circle(x, y, r, o = {}) {
    this.raw(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r.toFixed(2)}" ${this.st(o)}/>`);
  }
  text(x, y, s, o = {}) {
    this.raw(
      `<text transform="translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${o.rot || 0})" font-size="${o.size || 13}" text-anchor="${o.anchor || 'middle'}" fill="${o.fill || '#111'}" font-weight="${o.weight || 'normal'}"` +
        (o.halo === false ? '' : ' stroke="#fff" stroke-width="3.5" paint-order="stroke"') +
        `>${esc(s)}</text>`,
    );
  }
  toString() {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" font-family="Arial, Helvetica, sans-serif">` +
      `<defs><pattern id="hatch${this.id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#444" stroke-width="1"/></pattern></defs>` +
      `<rect width="${this.w}" height="${this.h}" fill="#fff"/>` +
      this.e.join('').split('url(#hatch)').join(`url(#hatch${this.id})`) +
      '</svg>'
    );
  }
}
function arrow(svg, tx, ty, dx, dy, s) {
  const px = -dy,
    py = dx;
  svg.poly(
    [
      [tx, ty],
      [tx + dx * s + px * s * 0.3, ty + dy * s + py * s * 0.3],
      [tx + dx * s - px * s * 0.3, ty + dy * s - py * s * 0.3],
    ],
    { stroke: '#1a4fa0', fill: '#1a4fa0', sw: 0.5 },
  );
}
function dim(svg, x1, y1, x2, y2, off, label, o = {}) {
  const dx = x2 - x1,
    dy = y2 - y1,
    len = Math.hypot(dx, dy);
  if (len < 0.5) return;
  const ux = dx / len,
    uy = dy / len,
    nx = -uy,
    ny = ux,
    sg = Math.sign(off) || 1;
  const ax = x1 + nx * off,
    ay = y1 + ny * off,
    bx = x2 + nx * off,
    by = y2 + ny * off;
  const st = { stroke: '#1a4fa0', sw: 0.8 };
  svg.line(x1 + nx * sg * 3, y1 + ny * sg * 3, ax + nx * sg * 5, ay + ny * sg * 5, st);
  svg.line(x2 + nx * sg * 3, y2 + ny * sg * 3, bx + nx * sg * 5, by + ny * sg * 5, st);
  svg.line(ax, ay, bx, by, st);
  const as = o.arrow || 6;
  if (len > as * 3) {
    arrow(svg, ax, ay, ux, uy, as);
    arrow(svg, bx, by, -ux, -uy, as);
  } else {
    arrow(svg, ax, ay, -ux, -uy, as);
    arrow(svg, bx, by, ux, uy, as);
    svg.line(ax - ux * 14, ay - uy * 14, ax, ay, st);
    svg.line(bx + ux * 14, by + uy * 14, bx, by, st);
  }
  let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (ang > 90) ang -= 180;
  if (ang < -90) ang += 180;
  svg.raw(
    `<text transform="translate(${((ax + bx) / 2).toFixed(1)},${((ay + by) / 2).toFixed(1)}) rotate(${ang.toFixed(1)})" font-size="${o.size || 12}" text-anchor="middle" dy="-3" fill="#1a4fa0" stroke="#fff" stroke-width="3.5" paint-order="stroke">${esc(label)}</text>`,
  );
}
function chain(svg, pts, off, X, Y, horiz, fixed, o = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1];
    if (horiz) dim(svg, X(a), fixed, X(b), fixed, off, svg.fmt(b - a), o);
    else dim(svg, fixed, Y(a), fixed, Y(b), off, svg.fmt(b - a), o);
  }
}

// ================= iso =================
const C30 = Math.cos(Math.PI / 6);
const mkIso = (s, ox, oy) => (x, y, z) => [ox + (x + y) * C30 * s, oy + ((x - y) * 0.5 - z) * s];
function fitIso(pts, rx, ry, rw, rh) {
  const I1 = mkIso(1, 0, 0);
  const q = pts.map((p) => I1(...p));
  const x0 = Math.min(...q.map((a) => a[0])),
    x1 = Math.max(...q.map((a) => a[0])),
    y0 = Math.min(...q.map((a) => a[1])),
    y1 = Math.max(...q.map((a) => a[1]));
  const sc = Math.min(rw / (x1 - x0), rh / (y1 - y0));
  return mkIso(sc, rx - x0 * sc + (rw - (x1 - x0) * sc) / 2, ry - y0 * sc + (rh - (y1 - y0) * sc) / 2);
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return '#' + [c(r), c(g), c(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
const rectYZ = (y0, z0, y1, z1) => [
  [y0, z0],
  [y1, z0],
  [y1, z1],
  [y0, z1],
];
function prism(svg, I, x0, x1, poly, col, o = {}) {
  const n = poly.length,
    lw = o.sw || 0.9;
  for (let i = 0; i < n; i++) {
    const a = poly[i],
      b = poly[(i + 1) % n];
    const dy = b[0] - a[0],
      dz = b[1] - a[1];
    const ny = dz,
      nz = -dy;
    if (-ny + nz > 1e-6) {
      const f = [I(x0, a[0], a[1]), I(x1, a[0], a[1]), I(x1, b[0], b[1]), I(x0, b[0], b[1])];
      svg.poly(f, { fill: shade(col, Math.abs(nz) > Math.abs(ny) ? 1.08 : 1.0), sw: lw });
    }
  }
  svg.poly(
    poly.map((p) => I(x1, p[0], p[1])),
    { fill: shade(col, 0.82), sw: lw },
  );
}
function callout(svg, p, n) {
  svg.circle(p[0], p[1], 10, { fill: '#fff', stroke: '#c0392b', sw: 1.4 });
  svg.text(p[0], p[1] + 4.3, n, { size: 12, weight: 'bold', fill: '#c0392b', halo: false });
}
function explode(svg, I, items, calls = true) {
  const prep = items.map((it) => {
    const d = it.off || [0, 0, 0];
    const poly = it.poly.map((p) => [p[0] + d[1], p[1] + d[2]]);
    const cy = poly.reduce((a, p) => a + p[0], 0) / poly.length,
      cz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    const x0 = it.x[0] + d[0],
      x1 = it.x[1] + d[0];
    return { ...it, poly, x0, x1, c: [(x0 + x1) / 2, cy, cz], key: (x0 + x1) / 2 - cy + cz * 0.9 };
  });
  prep.forEach((it) => {
    const d = it.off || [0, 0, 0];
    if (d[0] || d[1] || d[2])
      svg.line(...I(it.c[0] - d[0], it.c[1] - d[1], it.c[2] - d[2]), ...I(...it.c), {
        stroke: '#888',
        dash: '5,4',
        sw: 0.8,
      });
  });
  prep.sort((a, b) => a.key - b.key).forEach((it) => prism(svg, I, it.x0, it.x1, it.poly, it.col));
  if (calls)
    prep.forEach((it) => {
      const ys = it.poly.map((p) => p[0]),
        zs = it.poly.map((p) => p[1]);
      const y0 = Math.min(...ys),
        y1 = Math.max(...ys),
        z0 = Math.min(...zs),
        z1 = Math.max(...zs);
      let p;
      if (z1 - z0 <= 60 && it.x1 - it.x0 > 100) p = I((it.x0 + it.x1) / 2, (y0 + y1) / 2, z1);
      else if (it.x1 - it.x0 <= 20) p = I(it.x1, (y0 + y1) / 2, (z0 + z1) / 2);
      else p = I((it.x0 + it.x1) / 2, y0, (z0 + z1) / 2);
      callout(svg, p, it.n);
    });
}

// ids: keys of the parts that appear in the legend
const legend = (svg, x, y, ids, part, t) => {
  svg.text(x, y, t('legend.heading'), { anchor: 'start', size: 15, weight: 'bold', halo: false });
  ids.forEach((id, i) => {
    const p = part(id);
    callout(svg, [x + 10, y + 28 + i * 28], p.n);
    svg.text(x + 30, y + 33 + i * 28, `${p.qty}× ${p.name} — ${p.L} × ${p.W} × ${p.t}`, {
      anchor: 'start',
      size: 14,
      halo: false,
    });
  });
};

module.exports = { esc, Svg, arrow, dim, chain, mkIso, fitIso, shade, rectYZ, prism, callout, explode, legend };
