'use strict';
const fs = require('fs'),
  path = require('path');
// Gebruik: node genereer.js [maten.json] [uitvoermap]
const CFGFILE = process.argv[2] || path.join(__dirname, 'maten.json');
const OUT = process.argv[3] || path.join(__dirname, 'uitvoer');
const config = JSON.parse(fs.readFileSync(CFGFILE, 'utf8').replace(/^﻿/, ''));
(function valideer(c) {
  const veld = (obj, pad) => {
    const v = pad.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
    if (typeof v !== 'number' || !isFinite(v) || v <= 0)
      throw new Error('maten.json: "' + pad + '" ontbreekt of is geen positief getal');
    return v;
  };
  [
    'inbouwruimte.breedte',
    'inbouwruimte.hoogte',
    'inbouwruimte.diepte',
    'plafond.vlakDiepte',
    'indeling.hoogteOnderVak',
    'geleiders.lengteOnder',
    'geleiders.lengteBoven',
    'geleiders.speling',
    'plaat.lengte',
    'plaat.breedte',
    'plaat.zaagbreedte',
  ].forEach((p) => veld(c, p));
  if (c.plafond.vlakDiepte >= c.inbouwruimte.diepte)
    throw new Error('maten.json: plafond.vlakDiepte moet kleiner zijn dan inbouwruimte.diepte');
  if (c.indeling.hoogteOnderVak >= c.inbouwruimte.hoogte - 2 - 54)
    throw new Error('maten.json: indeling.hoogteOnderVak laat geen ruimte voor het bovenste vak');
})(config);
const IN = { B: config.inbouwruimte.breedte, H: config.inbouwruimte.hoogte, D: config.inbouwruimte.diepte };
const VLAK = config.plafond.vlakDiepte;
const SLOW = config.geleiders.lengteOnder,
  SUP = config.geleiders.lengteBoven,
  GCLR = config.geleiders.speling;
const SWd = config.plaat.lengte,
  SHt = config.plaat.breedte,
  KERF = config.plaat.zaagbreedte;
fs.mkdirSync(OUT, { recursive: true });

// Afkortingen in dit bestand:
//   kast        - afgeleide maten van de kast en de twee laden (W breedte, H hoogte, inW binnenbreedte, boxW ladebak)
//   DIKTE / DIKTE_9 - plaatdikte 18 en 9 mm
//   helling     - hoeveel de dakschuin naar achteren opschuift per mm hoogte (dy per dz)
//   yo(z), yi(z) - achterwand: buitenvlak en binnenvlak op hoogte z (diepte vanaf de kastvoorkant)
//   OX*/OYT/OYF/OZ* - randen van de inbouwruimte; OYT = diepte plafond bovenaan, OYF = diepte op de vloer
// ================= geometry (x breedte, y diepte vanaf kastvoorkant, z hoogte vanaf kastbodem) =================
const DIKTE = 18,
  DIKTE_9 = 9;
const helling = (IN.D - VLAK) / IN.H; // dy per dz van de dakschuin
const ANG = (Math.atan(1 / helling) * 180) / Math.PI;
const OX0 = -2,
  OZ0 = -1,
  OYF = IN.D - 18,
  OYT = VLAK - 18,
  OX1 = IN.B - 2,
  OZ1 = IN.H - 1; // inbouwruimte-rand (y vanaf kastvoorkant; voorpaneel y=-18)
const PHk = Math.round(9 * Math.hypot(1, helling)); // horizontale dikte van de 9 mm schuine achterwand
const roofY = (z) => OYT + (OZ1 - z) * helling; // plafondlijn
const yo = (z) => roofY(z) - 3; // buitenvlak achterwand (3 mm onder plafond)
const yi = (z) => yo(z) - PHk; // binnenvlak achterwand
const zlim = (u) => OZ1 - (u + 10 - yi(OZ1)) / helling; // hoogste punt voor ladezij op diepte u (10 mm speling)

// Hoogte-verlies ladebak t.o.v. vak: 10 mm speling onder (zie kast.low.z) + 21 mm boven (aanname uit het oorspronkelijke ontwerp).
const LADE_HOOGTEVERLIES = 31;
const kast = { W: IN.B - 4, H: IN.H - 2, clr: GCLR };
kast.inW = kast.W - 2 * DIKTE;
kast.boxW = kast.inW - 2 * kast.clr;
kast.compLow = config.indeling.hoogteOnderVak;
kast.compUp = kast.H - 3 * DIKTE - kast.compLow;
kast.shelf0 = DIKTE + kast.compLow;
kast.shelf1 = kast.shelf0 + DIKTE;
function mkDrawer(D, z, comp, name) {
  const d = { D, z, comp, name };
  d.tot = comp - LADE_HOOGTEVERLIES;
  d.Hf = d.tot - DIKTE_9;
  d.zs = z + DIKTE_9;
  d.zt = d.zs + 45;
  const hbRaw = zlim(D) - d.zs;
  d.hb = Math.floor(hbRaw / 5) * 5;
  if (d.hb < 45) throw new Error('geleider te lang voor ' + name + ' (achterhoogte ' + hbRaw.toFixed(1) + ')');
  d.u1 = D - (d.Hf - d.hb) * helling;
  if (d.u1 < 0) throw new Error('u1<0');
  d.batt =
    d.D > 500
      ? [1, 2].map((i) => Math.round((DIKTE + ((D - 2 * DIKTE) * i) / 3) / 5) * 5)
      : [Math.round((DIKTE + (D - 2 * DIKTE) / 2) / 5) * 5];
  return d;
}
kast.low = mkDrawer(SLOW, DIKTE + 10, kast.compLow, 'onder');
kast.up = mkDrawer(SUP, kast.shelf1 + 10, kast.compUp, 'boven');
const fh = Math.round((kast.shelf0 + kast.shelf1) / 2 - 1.5 + 0.5);
kast.fLow = { z0: 0, h: fh };
kast.fUp = { z0: fh + 3, h: kast.H - fh - 3 };
if (kast.fLow.h + 3 + kast.fUp.h !== kast.H) throw new Error('fronts');
if (Math.abs(kast.fLow.h + 1.5 - (kast.shelf0 + kast.shelf1) / 2) > 1) throw new Error('voeg niet op schot');
const hx = [kast.W / 4, (kast.W * 3) / 4];
const BFL = kast.boxW - 2 * DIKTE,
  BFP = Math.min(185, (BFL - 200) / 7);
const boxFrontU = Array.from({ length: 8 }, (_, i) => (BFL - 7 * BFP) / 2 + BFP * i);
const rowsAt = (zm) => {
  const d = yi(zm);
  const n = d > 600 ? 5 : d > 300 ? 3 : 2;
  const m = d > 300 ? 50 : 12;
  return Array.from({ length: n }, (_, i) => m + (i * (d - 2 * m)) / (n - 1));
};
const jointZ = [9, (kast.shelf0 + kast.shelf1) / 2, kast.H - 9];
const crow = (H) => {
  if (H <= 70) return [Math.round(H * 0.25), Math.round(H * 0.75)];
  const n = Math.round((H - 50) / 90) + 1;
  return Array.from({ length: n }, (_, i) => 25 + (i * (H - 50)) / (n - 1));
};
const fmt = (n) => {
  let s = (Math.round(n * 10) / 10).toString();
  return s.replace('.', ',');
};
const area = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
};

// ================= parts =================
const sidePoly = [
  [0, 0],
  [yi(kast.H), 0],
  [yi(0), kast.H],
  [0, kast.H],
]; // (u, v van boven)
const dsPoly = (d) => [
  [0, d.Hf],
  [d.D, d.Hf],
  [d.D, d.Hf - d.hb],
  [d.u1, 0],
  [0, 0],
];
const backLen = kast.H * Math.hypot(1, helling);
const parts = [
  {
    n: 1,
    name: 'Zijwand kast',
    qty: 2,
    L: Math.round(yi(0)),
    W: kast.H,
    t: 18,
    mat: 'multiplex 18',
    poly: sidePoly,
    note:
      'Trapezium: ' +
      Math.round(yi(0)) +
      ' onder, ' +
      Math.round(yi(kast.H)) +
      ' boven, ' +
      kast.H +
      ' hoog; links/rechts gespiegeld',
  },
  {
    n: 2,
    name: 'Bovenblad kast',
    qty: 1,
    L: kast.inW,
    W: Math.round(yi(kast.H - DIKTE)),
    t: 18,
    mat: 'multiplex 18',
    note: 'Achterkant onder 46° afgeschuind; bovenzijde ' + Math.round(yi(kast.H)) + ' diep',
  },
  {
    n: 3,
    name: 'Bodem kast',
    qty: 1,
    L: kast.inW,
    W: Math.round(yi(0)),
    t: 18,
    mat: 'multiplex 18',
    note: 'Achterkant onder 46° afgeschuind; bovenzijde ' + Math.round(yi(18)) + ' diep',
  },
  {
    n: 4,
    name: 'Tussenschot kast',
    qty: 1,
    L: kast.inW,
    W: Math.round(yi(kast.shelf0)),
    t: 18,
    mat: 'multiplex 18',
    note: 'Achterkant onder 46° afgeschuind; bovenzijde ' + Math.round(yi(kast.shelf1)) + ' diep',
  },
  {
    n: 5,
    name: 'Voorpaneel onderste lade',
    qty: 1,
    L: kast.W,
    W: kast.fLow.h,
    t: 18,
    mat: 'multiplex 18',
    note: 'Nerf horizontaal',
    noRot: true,
  },
  {
    n: 6,
    name: 'Voorpaneel bovenste lade',
    qty: 1,
    L: kast.W,
    W: kast.fUp.h,
    t: 18,
    mat: 'multiplex 18',
    note: 'Nerf horizontaal',
    noRot: true,
  },
  {
    n: 7,
    name: 'Achterwand (helft, schuin)',
    qty: 2,
    L: kast.W / 2,
    W: Math.ceil(backLen / 5) * 5,
    t: 9,
    mat: 'multiplex 9',
    note: 'Haaks gezaagd; onderkant na montage gelijk zagen met vloer',
  },
  {
    n: 8,
    name: 'Ladezijde onder',
    qty: 2,
    L: kast.low.D,
    W: kast.low.Hf,
    t: 18,
    mat: 'multiplex 18',
    poly: dsPoly(kast.low),
    note: 'Vijfhoek, zie tekening',
  },
  {
    n: 9,
    name: 'Lade voorpaneel onder',
    qty: 1,
    L: kast.boxW - 2 * DIKTE,
    W: kast.low.Hf,
    t: 18,
    mat: 'multiplex 18',
    note: '',
  },
  {
    n: 10,
    name: 'Lade achterpaneel onder',
    qty: 1,
    L: kast.boxW - 2 * DIKTE,
    W: kast.low.hb,
    t: 18,
    mat: 'multiplex 18',
    note: 'Laag achterpaneel',
  },
  {
    n: 11,
    name: 'Ladezijde boven',
    qty: 2,
    L: kast.up.D,
    W: kast.up.Hf,
    t: 18,
    mat: 'multiplex 18',
    poly: dsPoly(kast.up),
    note: 'Vijfhoek, zie tekening',
  },
  {
    n: 12,
    name: 'Lade voorpaneel boven',
    qty: 1,
    L: kast.boxW - 2 * DIKTE,
    W: kast.up.Hf,
    t: 18,
    mat: 'multiplex 18',
    note: '',
  },
  {
    n: 13,
    name: 'Lade achterpaneel boven',
    qty: 1,
    L: kast.boxW - 2 * DIKTE,
    W: kast.up.hb,
    t: 18,
    mat: 'multiplex 18',
    note: 'Laag achterpaneel',
  },
  {
    n: 14,
    name: 'Ladebodem onder',
    qty: 1,
    L: kast.boxW,
    W: kast.low.D,
    t: 9,
    mat: 'multiplex 9',
    note: 'Onder de zijkanten geschroefd',
  },
  {
    n: 15,
    name: 'Ladebodem boven',
    qty: 1,
    L: kast.boxW,
    W: kast.up.D,
    t: 9,
    mat: 'multiplex 9',
    note: 'Onder de zijkanten geschroefd',
  },
  {
    n: 16,
    name: 'Verstijvingslat ladebodem',
    qty: kast.low.batt.length + kast.up.batt.length,
    L: kast.boxW - 2 * DIKTE,
    W: 40,
    t: 18,
    mat: 'multiplex 18',
    note: kast.low.batt.length + ' in onderste lade, ' + kast.up.batt.length + ' in bovenste; op de kant',
  },
];
const onderdeel = (n) => parts.find((p) => p.n === n);

// ================= svg helpers =================
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
class Svg {
  static n = 0;
  constructor(w, h) {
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
    if (horiz) dim(svg, X(a), fixed, X(b), fixed, off, fmt(b - a), o);
    else dim(svg, fixed, Y(a), fixed, Y(b), off, fmt(b - a), o);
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

// ================= page frame =================
const PW = 1485,
  PH = 1050;
const pages = [];
const addPage = (title, scale, draw) => pages.push({ title, scale, draw });
function frame(svg, title, scale, idx, total) {
  svg.rect(12, 12, PW - 24, PH - 24, { sw: 1.5 });
  const bw = 440,
    bh = 66,
    bx = PW - 12 - bw,
    by = PH - 12 - bh;
  svg.rect(bx, by, bw, bh, { sw: 1.2, fill: '#fff' });
  svg.line(bx, by + 24, bx + bw, by + 24, { sw: 0.8 });
  svg.text(bx + 8, by + 17, 'Ladeblok knieschot — ' + title, {
    anchor: 'start',
    size: 14,
    weight: 'bold',
    halo: false,
  });
  svg.text(bx + 8, by + 42, 'Alle maten in mm · 18 mm en 9 mm multiplex · schroefverbindingen', {
    anchor: 'start',
    size: 11.5,
    halo: false,
  });
  svg.text(bx + 8, by + 59, 'Schaal ' + scale + ' · ' + new Date().toISOString().slice(0, 10), {
    anchor: 'start',
    size: 11.5,
    halo: false,
  });
  svg.text(bx + bw - 8, by + 59, `Blad ${idx}/${total}`, { anchor: 'end', size: 12, weight: 'bold', halo: false });
}
const COL = { ply: '#e6cf9f', ply2: '#d9bd86', front: '#c9a46a', back: '#d8c9a8' };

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
  svg.rect(X(0), Y(dBack), kast.W * sc2, 13 * sc2, h);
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
    'Achterwand schuin, 3 mm onder het plafond; 13 mm dik in doorsnede',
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
    svg.text(960, 120 + i * 22, l, { anchor: 'start', size: i ? 14 : 15, weight: i ? 'normal' : 'bold', halo: false }),
  );
});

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

// ================= PAGE 4: explosie kast =================
const legend = (svg, x, y, nums) => {
  svg.text(x, y, 'ONDERDELEN', { anchor: 'start', size: 15, weight: 'bold', halo: false });
  nums.forEach((n, i) => {
    callout(svg, [x + 10, y + 28 + i * 28], n);
    const p = onderdeel(n);
    svg.text(x + 30, y + 33 + i * 28, `${p.qty}× ${p.name} — ${p.L} × ${p.W} × ${p.t}`, {
      anchor: 'start',
      size: 14,
      halo: false,
    });
  });
};

addPage('Explosietekening kast', '≈ 1:3 (isometrisch)', (svg) => {
  const I = fitIso(
    [
      [-200, 0, -200],
      [kast.W + 200, Math.max(900, yo(0) + 120), kast.H + 200],
    ],
    60,
    150,
    880,
    800,
  );
  const nrm = [1 / Math.hypot(1, helling), helling / Math.hypot(1, helling)];
  explode(svg, I, [
    { n: 1, x: [0, DIKTE], poly: sidePoly, off: [-200, 0, 0], col: COL.ply },
    { n: 1, x: [kast.W - DIKTE, kast.W], poly: sidePoly, off: [200, 0, 0], col: COL.ply },
    {
      n: 3,
      x: [DIKTE, kast.W - DIKTE],
      poly: [
        [0, 0],
        [yi(0), 0],
        [yi(18), 18],
        [0, 18],
      ],
      off: [0, 0, -200],
      col: COL.ply2,
    },
    {
      n: 4,
      x: [DIKTE, kast.W - DIKTE],
      poly: [
        [0, kast.shelf0],
        [yi(kast.shelf0), kast.shelf0],
        [yi(kast.shelf1), kast.shelf1],
        [0, kast.shelf1],
      ],
      col: COL.ply2,
    },
    {
      n: 2,
      x: [DIKTE, kast.W - DIKTE],
      poly: [
        [0, kast.H - DIKTE],
        [yi(kast.H - DIKTE), kast.H - DIKTE],
        [yi(kast.H), kast.H],
        [0, kast.H],
      ],
      off: [0, 0, 200],
      col: COL.ply2,
    },
    {
      n: 7,
      x: [0, kast.W / 2],
      poly: [
        [yi(0), 0],
        [yo(0), 0],
        [yo(kast.H), kast.H],
        [yi(kast.H), kast.H],
      ],
      off: [-20, 260 * nrm[0], 260 * nrm[1]],
      col: COL.back,
    },
    {
      n: 7,
      x: [kast.W / 2, kast.W],
      poly: [
        [yi(0), 0],
        [yo(0), 0],
        [yo(kast.H), kast.H],
        [yi(kast.H), kast.H],
      ],
      off: [20, 260 * nrm[0], 260 * nrm[1]],
      col: COL.back,
    },
  ]);
  svg.text(
    60,
    110,
    'Montage: bodem plat op de vloer, zijwanden rechtop, dan tussenschot en bovenblad met afstandsblokken (' +
      kast.compLow +
      ' en ' +
      kast.compUp +
      ' mm).',
    { anchor: 'start', size: 14, halo: false },
  );
  legend(svg, 960, 180, [1, 2, 3, 4, 7]);
  [
    'Verbindingen: schroeven 5×60 vanuit de buitenzijde van de zijwand',
    'in de kopse kant van bodem, tussenschot en bovenblad (5, 3 en 2 per hoek, voorboren).',
    'Achterkanten van bodem, tussenschot en bovenblad 46° afgeschuind,',
    'zodat de schuine achterwand er vlak tegenaan ligt.',
    'Achterwand: schroeven 4×30, ca. elke 150 mm, op alle randen.',
  ].forEach((l, i) => svg.text(960, 360 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
});

// ================= PAGE 5/6: explosie lade =================
function drawerExplode(svg, d, nums) {
  const I = fitIso(
    [
      [-250, -470, -280],
      [kast.boxW + 250, d.D + 200, d.tot + 20],
    ],
    60,
    150,
    880,
    800,
  );
  const bw = kast.boxW,
    bd = d.D;
  const sideP = [
    [0, DIKTE_9],
    [bd, DIKTE_9],
    [bd, DIKTE_9 + d.hb],
    [d.u1, DIKTE_9 + d.Hf],
    [0, DIKTE_9 + d.Hf],
  ];
  const fr = d === kast.low ? kast.fLow : kast.fUp;
  const frontBottom = fr.z0 - d.z;
  const items = [
    { n: nums.bottom, x: [0, bw], poly: rectYZ(0, 0, bd, DIKTE_9), off: [0, 0, -260], col: COL.ply2 },
    ...d.batt.map((c) => ({
      n: 16,
      x: [DIKTE, bw - DIKTE],
      poly: rectYZ(c - 9, DIKTE_9, c + 9, DIKTE_9 + 40),
      off: [0, 0, -120],
      col: COL.ply2,
    })),
    { n: nums.side, x: [0, DIKTE], poly: sideP, off: [-220, 0, 0], col: COL.ply },
    { n: nums.side, x: [bw - DIKTE, bw], poly: sideP, off: [220, 0, 0], col: COL.ply },
    {
      n: nums.front,
      x: [DIKTE, bw - DIKTE],
      poly: rectYZ(0, DIKTE_9, DIKTE, DIKTE_9 + d.Hf),
      off: [0, -170, 0],
      col: COL.ply,
    },
    {
      n: nums.back,
      x: [DIKTE, bw - DIKTE],
      poly: rectYZ(bd - DIKTE, DIKTE_9, bd, DIKTE_9 + d.hb),
      off: [0, 170, 0],
      col: COL.ply,
    },
    {
      n: nums.panel,
      x: [-31, bw + 31],
      poly: rectYZ(-18, frontBottom, 0, frontBottom + fr.h),
      off: [0, -420, 0],
      col: COL.front,
    },
  ];
  explode(svg, I, items);
  legend(svg, 960, 180, [nums.panel, nums.side, nums.front, nums.back, nums.bottom, 16]);
  [
    'Hoekverbindingen: schroef 4,5×50 door de ladezijde in de kopse kant',
    'van voor- en achterpaneel (voorboren 3 mm).',
    'Ladebodem 9 mm: schroeven 4×25 onderlangs, ca. elke 150 mm.',
    'Latten: lijmen en van onderaf vastschroeven (8× per lat).',
    'Voorpaneel: van binnenuit met 8 schroeven 4×30.',
    'Achterpaneel is laag (' + d.hb + ' mm): de zijkant loopt schuin naar beneden.',
  ].forEach((l, i) => svg.text(960, 390 + i * 22, l, { anchor: 'start', size: 13, halo: false }));
}
addPage('Explosietekening onderste lade', '≈ 1:3 (isometrisch)', (svg) =>
  drawerExplode(svg, kast.low, { panel: 5, side: 8, front: 9, back: 10, bottom: 14 }),
);
addPage('Explosietekening bovenste lade', '≈ 1:3 (isometrisch)', (svg) =>
  drawerExplode(svg, kast.up, { panel: 6, side: 11, front: 12, back: 13, bottom: 15 }),
);

// ================= onderdelen =================
function pdef(n) {
  const p = onderdeel(n);
  const o = { holes: [], dash: [], notes: [], extra: [], chU: null, chV: null, vLeft: true };
  const H = (u, v, r, extra) => o.holes.push({ u, v, r, ...extra });
  if (n === 1) {
    o.poly = p.poly;
    jointZ.forEach((zm) => rowsAt(zm).forEach((u) => H(u, kast.H - zm, 2.75)));
    o.dash.push({
      u: 0,
      v: kast.H - kast.low.zt,
      w: kast.low.D,
      h: 45,
      label: 'geleider onder (onderkant op ' + kast.low.zs + ' van onder)',
      col: '#c0392b',
    });
    o.dash.push({
      u: 0,
      v: kast.H - kast.up.zt,
      w: kast.up.D,
      h: 45,
      label: 'geleider boven (onderkant op ' + kast.up.zs + ' van onder)',
      col: '#c0392b',
    });
    [
      [kast.H - DIKTE, yi(kast.H)],
      [kast.shelf0, yi(kast.shelf1)],
      [0, yi(18)],
    ].forEach(([z0, w]) => o.dash.push({ u: 0, v: kast.H - z0 - 18, w, h: 18, col: '#555' }));
    o.chV = [0, 18, kast.H - kast.shelf1, kast.H - kast.shelf0, kast.H - DIKTE, kast.H];
    o.vLeft = false;
    o.extra = [{ a: [0, 0], b: [yi(kast.H), 0], off: -26, label: fmt(yi(kast.H)) }];
    o.notes = [
      'Gaten Ø5,5 verzonken aan de buitenzijde',
      'Rijen: onder ' +
        rowsAt(9).length +
        ', schot ' +
        rowsAt((kast.shelf0 + kast.shelf1) / 2).length +
        ', boven ' +
        rowsAt(kast.H - 9).length +
        ' gaten',
      'Voorkant = linkerkant (verticale rand ' + kast.H + ')',
      'Gestippeld: panelen en geleiders (binnenzijde)',
      'Links/rechts gespiegeld',
    ];
  }
  if (n === 2 || n === 3 || n === 4) {
    const zm = n === 2 ? kast.H - 9 : n === 3 ? 9 : (kast.shelf0 + kast.shelf1) / 2;
    rowsAt(zm).forEach((v) => {
      H(0, v, 1.75);
      H(p.L, v, 1.75);
    });
    o.chV = [0, ...rowsAt(zm), p.W];
    o.vLeft = true;
    o.notes = [
      'Kopse gaten Ø3,5, 40 mm diep, aan beide uiteinden',
      'Zelfde posities als in de zijwand',
      'Voorkant = bovenkant van de tekening',
      'Achterkant: kantel zaagblad 46°, lange zijde onder',
    ];
    if (n === 4) o.notes.push('Onderkant tussenschot ' + kast.shelf0 + ' mm boven onderkant kast');
  }
  if (n === 5 || n === 6) {
    const fr = n === 5 ? kast.fLow : kast.fUp,
      d = n === 5 ? kast.low : kast.up;
    const top = fr.z0 + fr.h - (d.z + d.tot),
      bot = d.z - fr.z0;
    hx.forEach((c) => [-80, 80].forEach((dd) => H(c + dd, p.W / 2, 2.25)));
    o.dash.push({ u: DIKTE + kast.clr, v: top, w: kast.boxW, h: d.tot, label: 'ladebak erachter', col: '#c0392b' });
    const vm = fr.z0 + fr.h - (d.zs + d.Hf / 2);
    boxFrontU.forEach((u) => H(2 * DIKTE + kast.clr + u, vm, 1.5, { cross: true }));
    o.chU = [0, hx[0] - 80, hx[0] + 80, hx[1] - 80, hx[1] + 80, kast.W];
    o.chV = [0, top, p.W - bot, p.W];
    o.vLeft = true;
    o.notes = [
      'Gaten Ø4,5 voor greepstang, 160 mm hart',
      'Hart op ' + fmt(hx[0]) + ' en ' + fmt(hx[1]) + ' mm, hartlijn op halve hoogte',
      'Kruisjes: 8 schroeven 4×30 van binnenuit',
      'Onderkant voorpaneel ligt ' + bot + ' mm onder onderkant ladebak',
    ];
  }
  if (n === 8 || n === 11) {
    const d = n === 8 ? kast.low : kast.up;
    o.poly = p.poly;
    crow(d.Hf).forEach((h) => H(9, d.Hf - h, 2.25));
    crow(d.hb).forEach((h) => H(d.D - 9, d.Hf - h, 2.25));
    o.dash.push({
      u: 0,
      v: d.Hf - 45,
      w: d.D,
      h: 45,
      label: 'geleider (buitenzijde), voorkant en onderkant gelijk',
      col: '#c0392b',
    });
    o.chU = [0, d.u1, d.D];
    o.extra = [{ a: [d.D, d.Hf - d.hb], b: [d.D, d.Hf], off: -28, label: String(d.hb) }];
    o.vLeft = true;
    o.chV = null;
    o.notes = [
      'Gaten Ø4,5 verzonken aan de buitenzijde',
      'Hoekpunten (diepte; hoogte van onder):',
      `(0;0) (${d.D};0) (${d.D};${d.hb}) (${fmt(d.u1)};${d.Hf}) (0;${d.Hf})`,
      'Schuine zijde loopt parallel aan het plafond',
      'Links/rechts gespiegeld; voorkant = linkerkant',
    ];
  }
  if (n === 9 || n === 12 || n === 10 || n === 13) {
    const d = n === 9 || n === 10 ? kast.low : kast.up,
      front = n === 9 || n === 12;
    crow(p.W).forEach((v) => {
      H(0, v, 1.5);
      H(p.L, v, 1.5);
    });
    if (front) boxFrontU.forEach((u) => H(u, p.W / 2, 2));
    o.chV = [0, ...crow(p.W), p.W];
    o.vLeft = true;
    o.chU = front ? [0, ...boxFrontU, p.L] : null;
    o.notes = [
      'Kopse gaten Ø3,0, 30 mm diep (uiteinden)',
      front ? '8 gaten Ø4 door het paneel voor het voorpaneel' : 'Zonder gaten voor voorpaneel',
    ];
  }
  if (n === 14 || n === 15) {
    const d = n === 14 ? kast.low : kast.up;
    const nx = Math.round(p.L / 150),
      ny = Math.round(p.W / 150);
    for (let i = 0; i < nx; i++) {
      const u = ((i + 0.5) * p.L) / nx;
      H(u, 9, 2);
      H(u, p.W - 9, 2);
    }
    for (let i = 0; i < ny; i++) {
      const v = ((i + 0.5) * p.W) / ny;
      H(9, v, 2);
      H(p.L - 9, v, 2);
    }
    d.batt.forEach((c) => {
      o.dash.push({ u: DIKTE, v: c - 9, w: p.L - 2 * DIKTE, h: 18, col: '#555' });
      boxFrontU.forEach((u) => H(DIKTE + u, c, 2));
    });
    o.chV = [0, ...d.batt, p.W];
    o.vLeft = true;
    o.notes = [
      'Schroeven 4×25 verzonken, 9 mm van de rand',
      'Gestippeld: latten op ' + d.batt.join(' en ') + ' mm',
      'Bovenkant tekening = voorkant lade',
    ];
  }
  if (n === 7) {
    const pitch = (len) => {
      const k = Math.round(len / 150);
      return Array.from({ length: k }, (_, i) => ((i + 0.5) * len) / k);
    };
    const f = Math.hypot(1, helling),
      LS = backLen;
    const bands = [
      [0, 18 * f],
      [(kast.H - kast.shelf1) * f, (kast.H - kast.shelf0) * f],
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
      'Gaten Ø3 voorboren, schroef 4×30',
      'Tekening = linker helft; rechter gespiegeld',
      'Gestippeld: onderliggende randen van de kast',
      'Bovenkant tekening = bovenkant kast (schuin)',
      'Centrale naad 1 mm open; gelijk zagen met vloer na montage',
    ];
  }
  if (n === 16) {
    boxFrontU.forEach((u) => H(u, 20, 1.2));
    o.chU = [0, ...boxFrontU, p.L];
    o.notes = [
      'Lijmen en van onderaf schroeven (4×25)',
      'door de ladebodem: 8 per lat',
      'Op de kant plaatsen (40 mm hoog)',
      'Onderste lade: 2 stuks, bovenste lade: 1 stuk',
    ];
  }
  return o;
}
function drawPart(svg, ox, oy, p, maxW, maxH) {
  const d = pdef(p.n);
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
const partPages = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14, 15], [16]];
partPages.forEach((grp, gi) => {
  addPage('Onderdelen ' + (gi + 1) + '/' + partPages.length, 'getekend, zie maatlijnen', (svg) => {
    let y = 70;
    grp.forEach((n) => {
      const p = onderdeel(n);
      const r = drawPart(svg, 110, y + 6, p, 760, 200);
      const tx = 1030;
      callout(svg, [tx, y + 16], n);
      svg.text(tx + 20, y + 21, p.name, { anchor: 'start', size: 17, weight: 'bold', halo: false });
      svg.text(tx, y + 50, `Aantal: ${p.qty}×   Materiaal: ${p.mat}`, { anchor: 'start', size: 14, halo: false });
      svg.text(tx, y + 72, `Maat: ${fmt(p.L)} × ${fmt(p.W)} × ${p.t} mm${p.poly ? ' (omhullende)' : ''}`, {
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

// ================= nesting =================

function pair(poly, i, j) {
  const sx = poly[i][0] + poly[j][0],
    sy = poly[i][1] + poly[j][1];
  let B = poly.map((p) => [sx - p[0], sy - p[1]]);
  const dx = poly[j][0] - poly[i][0],
    dy = poly[j][1] - poly[i][1],
    l = Math.hypot(dx, dy);
  let nx = dy / l,
    ny = -dx / l;
  const cen = (pts) => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  const cA = cen(poly),
    cB = cen(B);
  if (nx * (cB[0] - cA[0]) + ny * (cB[1] - cA[1]) < 0) {
    nx = -nx;
    ny = -ny;
  }
  B = B.map((p) => [p[0] + nx * KERF, p[1] + ny * KERF]);
  const all = [...poly, ...B];
  const mx = Math.min(...all.map((p) => p[0])),
    my = Math.min(...all.map((p) => p[1]));
  const sh = (a) => a.map((p) => [p[0] - mx, p[1] - my]);
  const w = Math.max(...all.map((p) => p[0])) - mx,
    h = Math.max(...all.map((p) => p[1])) - my;
  return { w: Math.ceil(w), h: Math.ceil(h), shapes: [sh(poly), sh(B)] };
}
function items(mat) {
  const r = [];
  parts
    .filter((p) => p.mat === mat)
    .forEach((p) => {
      if (p.n === 1 || p.n === 11) {
        const pr = p.n === 1 ? pair(p.poly, 1, 2) : pair(p.poly, 2, 3);
        r.push({
          n: p.n,
          name: p.name + ' (2×, paar)',
          w: pr.w,
          h: pr.h,
          noRot: true,
          shapes: pr.shapes,
          area: 2 * area(p.poly),
        });
      } else
        for (let i = 0; i < p.qty; i++)
          r.push({ n: p.n, name: p.name, w: p.L, h: p.W, noRot: !!p.noRot, area: p.L * p.W });
    });
  return r;
}
function pack(its) {
  const sheets = [];
  const place = (s, it) => {
    let best = null;
    s.free.forEach((f, i) => {
      for (const rot of [false, true]) {
        if (rot && it.noRot) continue;
        const w = (rot ? it.h : it.w) + KERF,
          h = (rot ? it.w : it.h) + KERF;
        if (w <= f.w && h <= f.h) {
          const score = Math.min(f.w - w, f.h - h) + (rot ? 40 : 0);
          if (!best || score < best.score) best = { i, rot, w, h, score };
        }
      }
    });
    if (!best) return false;
    const f = s.free.splice(best.i, 1)[0];
    s.placed.push({ ...it, x: f.x, y: f.y, pw: best.w - KERF, ph: best.h - KERF, rot: best.rot });
    const rw = f.w - best.w,
      rh = f.h - best.h;
    let r, b;
    if (rw < rh) {
      r = { x: f.x + best.w, y: f.y, w: rw, h: best.h };
      b = { x: f.x, y: f.y + best.h, w: f.w, h: rh };
    } else {
      r = { x: f.x + best.w, y: f.y, w: rw, h: f.h };
      b = { x: f.x, y: f.y + best.h, w: best.w, h: rh };
    }
    [r, b].forEach((q) => {
      if (q.w > 0 && q.h > 0) s.free.push(q);
    });
    return true;
  };
  [...its]
    .sort((a, b) => b.w * b.h - a.w * a.h)
    .forEach((it) => {
      for (const s of sheets) if (place(s, it)) return;
      const s = { free: [{ x: 0, y: 0, w: SWd + KERF, h: SHt + KERF }], placed: [] };
      sheets.push(s);
      if (!place(s, it)) throw new Error('past niet: ' + it.name);
    });
  return sheets;
}
const sheets18 = pack(items('multiplex 18')),
  sheets9 = pack(items('multiplex 9'));
const allSheets = [...sheets18.map((s) => ({ s, mat: '18 mm' })), ...sheets9.map((s) => ({ s, mat: '9 mm' }))];
const palette = [
  '#e9b8b8',
  '#f2d2a0',
  '#f0e29a',
  '#c8e3a8',
  '#a9dcc4',
  '#a8d6ea',
  '#b9c3ef',
  '#d4b7ec',
  '#efb6d9',
  '#d0d0d0',
  '#f5c9a6',
  '#bfe0e0',
  '#e0cfa8',
  '#c9d9a0',
  '#e3b8c8',
  '#b8c8e3',
];
allSheets.forEach((sh, si) => {
  const used = sh.s.placed.reduce((a, q) => a + q.area, 0),
    pct = Math.round((used / (SWd * SHt)) * 100);
  sh.pct = pct;
  addPage(`Plaatindeling ${si + 1}/${allSheets.length} (${sh.mat})`, '1:1,8', (svg) => {
    const sc = Math.min(0.55, 1360 / SWd, 700 / SHt),
      ox = 40,
      oy = 110;
    svg.text(
      ox,
      oy - 40,
      `Plaat ${si + 1}: multiplex ${sh.mat} · ${SWd} × ${SHt} mm · zaagbreedte ${KERF} mm · benut ${pct}%`,
      { anchor: 'start', size: 16, weight: 'bold', halo: false },
    );
    svg.rect(ox, oy, SWd * sc, SHt * sc, { fill: '#f1f1f1', sw: 1.5 });
    sh.s.placed.forEach((q) => {
      const col = palette[(q.n - 1) % palette.length];
      if (q.shapes)
        q.shapes.forEach((poly) =>
          svg.poly(
            poly.map((p) => [ox + (q.x + p[0]) * sc, oy + (q.y + p[1]) * sc]),
            { fill: col, sw: 1.1 },
          ),
        );
      else svg.rect(ox + q.x * sc, oy + q.y * sc, q.pw * sc, q.ph * sc, { fill: col, sw: 1.1 });
      const cx = ox + (q.x + q.pw / 2) * sc,
        cy = oy + (q.y + q.ph / 2) * sc;
      if (q.ph * sc > 34) {
        svg.text(cx, cy - 6, `${q.n} · ${q.name}`, { size: 12 });
        svg.text(cx, cy + 12, `${q.pw} × ${q.ph}${q.rot ? ' (gedraaid)' : ''}`, { size: 12 });
      } else svg.text(cx, cy + 4, `${q.n} · ${q.pw} × ${q.ph}`, { size: 10 });
    });
    dim(svg, ox, oy + SHt * sc, ox + SWd * sc, oy + SHt * sc, 24, String(SWd));
    dim(svg, ox + SWd * sc, oy, ox + SWd * sc, oy + SHt * sc, -24, String(SHt));
    svg.text(
      ox,
      oy + SHt * sc + 70,
      'Nummers verwijzen naar de onderdelenlijst. Coordinaten linksboven per onderdeel staan in plaatindeling.csv.',
      { anchor: 'start', size: 13, halo: false },
    );
    svg.text(
      ox,
      oy + SHt * sc + 92,
      'Nerf: onderdelen met "(gedraaid)" hebben nerf dwars; voorpanelen (5, 6) en trapeziumparen zijn niet gedraaid. Trapeziumparen: eerst de schuine lijn zagen.',
      { anchor: 'start', size: 13, halo: false },
    );
  });
});

// ================= gewichten =================
const kg18 = 12.2,
  kg9 = 6.1;
const A = (n) => (onderdeel(n).poly ? area(onderdeel(n).poly) : onderdeel(n).L * onderdeel(n).W) / 1e6;
const wLow = (2 * A(8) + A(9) + A(10) + kast.low.batt.length * A(16) + A(5)) * kg18 + A(14) * kg9;
const wUp = (2 * A(11) + A(12) + A(13) + kast.up.batt.length * A(16) + A(6)) * kg18 + A(15) * kg9;

// ================= output =================
const total = pages.length;
const pageSvgs = pages.map((pg, i) => {
  const svg = new Svg(PW, PH);
  pg.draw(svg);
  frame(svg, pg.title, pg.scale, i + 1, total);
  const fn =
    String(i + 1).padStart(2, '0') +
    '-' +
    pg.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-+$/g, '') +
    '.svg';
  fs.writeFileSync(path.join(OUT, fn), svg.toString());
  return { fn, svg: svg.toString(), title: pg.title };
});
const csv = (rows) =>
  '﻿' +
  rows
    .map((r) =>
      r
        .map((c) => {
          const t = String(c);
          return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
        })
        .join(';'),
    )
    .join('\r\n') +
  '\r\n';
fs.writeFileSync(
  path.join(OUT, 'zaaglijst.csv'),
  csv([
    ['Nr', 'Onderdeel', 'Aantal', 'Lengte (mm)', 'Breedte (mm)', 'Dikte (mm)', 'Materiaal', 'Opmerking'],
    ...parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, p.note]),
  ]),
);
const nestRows = [
  ['Plaat', 'Dikte', 'Onderdeel nr', 'Onderdeel', 'x (mm)', 'y (mm)', 'Lengte x (mm)', 'Breedte y (mm)', 'Gedraaid'],
];
allSheets.forEach((sh, si) =>
  [...sh.s.placed]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((q) => nestRows.push([si + 1, sh.mat, q.n, q.name, q.x, q.y, q.pw, q.ph, q.rot ? 'ja' : 'nee'])),
);
fs.writeFileSync(path.join(OUT, 'plaatindeling.csv'), csv(nestRows));
const n18 = sheets18.length,
  n9 = sheets9.length;
const cornerScr = (d) => 2 * crow(d.Hf).length + 2 * crow(d.hb).length;
const scr = {
  carcass: 2 * jointZ.reduce((a, z) => a + rowsAt(z).length, 0),
  corner: cornerScr(kast.low) + cornerScr(kast.up),
};
const pitchN = (len) => Math.round(len / 150);
const scr4x30 = 2 * (3 * pitchN(onderdeel(7).L) + pitchN(backLen)) + 2 * boxFrontU.length;
const bottomScr = [kast.low, kast.up].reduce(
  (a, d) => a + 2 * Math.round(kast.boxW / 150) + 2 * Math.round(d.D / 150) + 8 * d.batt.length,
  0,
);
const hw = [
  ['Artikel', 'Aantal', 'Opmerking'],
  ['Multiplex 18 mm, ' + SWd + ' × ' + SHt, n18, 'zie plaatindeling'],
  ['Multiplex 9 mm, ' + SWd + ' × ' + SHt, n9, 'achterwand en ladebodems'],
  [
    'Kogelgeleiders 45 mm breed, vol uittrekbaar, lengte ' + kast.low.D + ' mm',
    '1 paar (2 stuks)',
    'onderste lade; ≥ 60 kg per paar',
  ],
  [
    'Kogelgeleiders 45 mm breed, vol uittrekbaar, lengte ' + kast.up.D + ' mm',
    '1 paar (2 stuks)',
    'bovenste lade; ≥ 60 kg per paar',
  ],
  ['Greepstang, 160 mm hartafstand (M4)', 4, '2 per lade'],
  ['Bouten M4 × 45 voor greepstang', 8, 'met ringetjes'],
  ['Schroeven 5×60 verzonken (kasthoeken)', scr.carcass + 5, scr.carcass + ' nodig + reserve'],
  ['Schroeven 4,5×50 verzonken (ladehoeken)', scr.corner + 6, scr.corner + ' nodig + reserve'],
  ['Schroeven 4×30 verzonken (achterwand + voorpanelen)', scr4x30 + 10, scr4x30 + ' nodig + reserve'],
  ['Schroeven 4×25 verzonken (ladebodems en latten)', bottomScr + 10, bottomScr + ' nodig + reserve'],
  ['Montageschroeven geleiders', 'zie verpakking', 'meestal bijgeleverd'],
  ['Houtlijm (PVA)', '1 fles', 'voor latten en hoeken'],
  ['Afstandsblokken (afval)', 2, 'hoogte ' + kast.compLow + ' en ' + kast.compUp + ' mm'],
];
fs.writeFileSync(path.join(OUT, 'stuklijst.csv'), csv(hw));

const tbl = (head, rows) =>
  `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const diagCar = Math.hypot(kast.W, kast.H),
  diagLow = Math.hypot(kast.boxW, kast.low.D),
  diagUp = Math.hypot(kast.boxW, kast.up.D);
const c1 = (x) => fmt(x);
const steps = [
  'Zagen: volg de plaatindeling. De zijwanden (1) en bovenste ladezijden (11) zijn trapezia/vijfhoeken die als paar uit één rechthoek komen: zaag eerst de rechte lijnen, dan de schuine lijn tussen de twee stukken. Schrijf het onderdeelnummer op elk stuk.',
  'Afschuinen: zaag de achterkant van bodem (3), tussenschot (4) en bovenblad (2) met het zaagblad 46° gekanteld, zodat de lange zijde onderaan zit (zie maten in de tekening). De schuine achterwand ligt hier straks vlak tegenaan.',
  'Voorboren: boor alle gaten voor (zie onderdelentekeningen). Kopse gaten Ø3,5 / Ø3,0, doorgangsgaten Ø4,5 / Ø5,5 met verzinkboor.',
  'Kast: leg de bodem (3) plat op een vlakke vloer, afschuining naar achteren. Zet de zijwanden (1) rechtop aan weerszijden: onderkanten gelijk, voorkanten gelijk, de schuine kant naar achteren. Schroef 5×60 (' +
    rowsAt(9).length +
    ' per hoek). Laat een helper ondersteunen.',
  'Zet het tussenschot (4) op een afstandsblok van ' +
    kast.compLow +
    ' mm boven de bodem, voorkanten gelijk, en schroef vast (' +
    rowsAt((kast.shelf0 + kast.shelf1) / 2).length +
    ' per hoek). Zet daarna het bovenblad (2) op een blok van ' +
    kast.compUp +
    ' mm boven het tussenschot en schroef vast (' +
    rowsAt(kast.H - 9).length +
    ' per hoek).',
  'Haaksheid: meet de diagonalen aan de voorzijde (' +
    c1(diagCar) +
    ' mm bij ' +
    kast.W +
    ' × ' +
    kast.H +
    '), verschil maximaal 1 mm. Schroef daarna de twee achterwand-helften (7) vast op de schuine randen (4×30, ca. elke 150 mm). Zaag de achterwand daarna onderaan gelijk met de onderkant van de bodem.',
  'Ladebakken: leg de zijkanten, schroef voorpaneel en achterpaneel ertussen (4,5×50). Let op: het achterpaneel is laag, de zijkant loopt schuin naar beneden. Meet de diagonalen (' +
    c1(diagLow) +
    ' mm onder, ' +
    c1(diagUp) +
    ' mm boven).',
  'Leg de ladebodem (14 of 15) onder de bak en schroef 4×25 rondom, ca. elke 150 mm. Lijm en schroef de verstijvingslatten (16) van onderaf vast op ' +
    kast.low.batt.join(' en ') +
    ' mm (onder) en ' +
    kast.up.batt.join(' en ') +
    ' mm (boven) van de voorkant.',
  'Geleiders: monteer de kastdelen op de zijwanden. Onderkant onderste geleider op ' +
    kast.low.zs +
    ' mm, bovenste op ' +
    kast.up.zs +
    ' mm boven de onderkant van de kast, voorkant gelijk met de voorkant van de kast. Gebruik een mal. Onderste geleider ' +
    kast.low.D +
    ' mm, bovenste ' +
    kast.up.D +
    ' mm.',
  'Monteer de ladedelen op de buitenzijde van de ladebakken: onderkant gelijk aan onderkant ladezijde, voorkant gelijk met de voorkant. Schuif de bakken in en controleer: loopt licht, zonder zwaaien, de schuine zijde raakt het plafond of de achterwand niet.',
  'Voorpanelen: 3 mm afstandsplaatjes tussen de twee panelen. Klem eerst het onderste voorpaneel (5) op de ladebak: onderkant gelijk met onderkant kast, zijkanten gelijk. Schroef van binnenuit 8 schroeven 4×30. Doe dit ook voor het bovenste (6).',
  'Greepstangen: boor met de tekening Ø4,5 door voorpaneel en ladevoorkant, monteer met M4-bouten.',
  'Plaats het ladeblok in de inbouwruimte en zet het vast aan wand of knieschot. Afwerking (schuren, lak of olie) bij voorkeur vóór het monteren van het beslag.',
];
const notes = [
  'Profiel: dit ontwerp gaat uit van ' +
    VLAK +
    ' mm vlak plafond vanaf het voorpaneel, daarna ' +
    fmt(ANG) +
    '° schuin naar de vloer op ' +
    IN.D +
    ' mm. Meet dit na in de inbouwruimte en geef afwijkingen door; alle schuine maten volgen daaruit.',
  'Gewicht: een lege onderste lade weegt ca. ' +
    wLow.toFixed(0) +
    ' kg, de bovenste ca. ' +
    wUp.toFixed(0) +
    ' kg (multiplex ca. 680 kg/m³). Met kleding komt de onderste op 30 tot 40 kg. Gebruik geleiders met een draagvermogen van minimaal 60 kg per paar.',
  'Geleiderlengte: ' +
    kast.low.D +
    ' mm en ' +
    kast.up.D +
    ' mm zijn niet bij elke leverancier leverbaar. Is 600 resp. 350 mm de grootste maat, geef dat door; de tekeningen worden aangepast. Een langere geleider dan ' +
    kast.up.D +
    ' mm past boven niet.',
  'De bovenste lade is een wig: voorin ' +
    kast.up.Hf +
    ' mm hoog, achterin ' +
    kast.up.hb +
    ' mm. Dat past bij een schuine achterkant, maar is minder ruim dan een rechte lade.',
  'Draagvermogen van de bodem: 9 mm met latten. Voor zware inhoud een extra lat toevoegen.',
];
const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Ladeblok knieschot — werktekeningen</title>
<style>@page{size:A3 landscape;margin:0}body{margin:0;background:#ddd;font-family:Arial,Helvetica,sans-serif;color:#111}
.page{width:420mm;height:297mm;background:#fff;margin:10px auto;box-sizing:border-box;page-break-after:always;overflow:hidden;position:relative}
.page svg{width:100%;height:100%}.txt{padding:16mm}h1{margin:0 0 6mm}h2{margin:8mm 0 3mm;font-size:18px}table{border-collapse:collapse;font-size:13px;width:100%}
th,td{border:1px solid #999;padding:3px 7px;text-align:left}th{background:#eee}ol{font-size:14px;line-height:1.5;padding-left:20px}p,li{font-size:14px}
@media print{body{background:#fff}.page{margin:0}}</style></head><body>
<div class="page txt"><h1>Ladeblok knieschot — zaaglijst en stuklijst</h1>
<h2>Zaaglijst</h2>${tbl(
  ['Nr', 'Onderdeel', 'Aantal', 'Lengte', 'Breedte', 'Dikte', 'Materiaal', 'Opmerking'],
  parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, p.note]),
)}
<h2>Beslag en materiaal</h2>${tbl(hw[0], hw.slice(1))}
<h2>Plaatverbruik</h2><p>${n18} platen 18 mm en ${n9} platen 9 mm (${SWd} × ${SHt}). Benutting: ${allSheets.map((s, i) => `plaat ${i + 1}: ${s.pct}%`).join(', ')}.</p></div>
<div class="page txt"><h1>Montagevolgorde</h1><ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
<h2>Let op</h2><ul>${notes.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
${pageSvgs.map((p) => `<div class="page">${p.svg}</div>`).join('\n')}
</body></html>`;
fs.writeFileSync(path.join(OUT, 'tekeningenboek.html'), html);
console.log(
  'pages',
  total,
  'sheets18',
  n18,
  'sheets9',
  n9,
  'weights',
  wLow.toFixed(1),
  wUp.toFixed(1),
  'ang',
  ANG.toFixed(1),
);
console.log('low', JSON.stringify(kast.low), '\nup', JSON.stringify(kast.up));
allSheets.forEach((s, i) => console.log('sheet', i + 1, s.mat, s.pct + '%', s.s.placed.map((q) => q.n).join(',')));
console.log(pageSvgs.map((p) => p.fn).join('\n'));
