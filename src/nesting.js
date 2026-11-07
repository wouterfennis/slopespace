'use strict';
const { area } = require('./util');

// Plaatindeling zonder tekenwerk: onderdelen -> platen met posities en zaagsneden.
// Alle posities in mm vanaf de linkerbovenhoek van de plaat (x langs de lengte, y over de breedte).
// De indeling is guillotine: elke vrije rechthoek wordt met twee doorlopende sneden afgesplitst,
// dus elke indeling is met een gewone tafelzaag uit te voeren.

// Twee gelijke veelhoeken (180° gedraaid) tegen elkaar langs de zijde i->j, met een zaagbreedte ertussen.
function pair(poly, i, j, kerf) {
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
  B = B.map((p) => [p[0] + nx * kerf, p[1] + ny * kerf]);
  const all = [...poly, ...B];
  const mx = Math.min(...all.map((p) => p[0])),
    my = Math.min(...all.map((p) => p[1]));
  const sh = (a) => a.map((p) => [p[0] - mx, p[1] - my]);
  const w = Math.max(...all.map((p) => p[0])) - mx,
    h = Math.max(...all.map((p) => p[1])) - my;
  return { w: Math.ceil(w), h: Math.ceil(h), shapes: [sh(poly), sh(B)] };
}

// Te plaatsen stukken voor één materiaal. Nerf 'lengte' (standaard) mag niet gedraaid worden, 'vrij' wel.
function maakItems(parts, mat, kerf) {
  const r = [];
  parts
    .filter((p) => p.mat === mat)
    .forEach((p) => {
      if (p.paar) {
        const pr = pair(p.poly, p.paar[0], p.paar[1], kerf);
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
          r.push({ n: p.n, name: p.name, w: p.L, h: p.W, noRot: p.nerf !== 'vrij', area: p.L * p.W });
    });
  return r;
}

// Volgordes waarin de stukken worden geplaatst; de beste uitkomst wint (eerste bij gelijkspel).
const VOLGORDES = [
  ['oppervlak', (a, b) => b.w * b.h - a.w * a.h],
  ['langste zijde', (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h],
  ['hoogte', (a, b) => b.h - a.h || b.w - a.w],
  ['breedte', (a, b) => b.w - a.w || b.h - a.h],
];

function packMet(its, { lengte, breedte, kerf }, sorteer) {
  const sheets = [];
  const place = (s, it) => {
    let best = null;
    s.free.forEach((f, i) => {
      for (const rot of [false, true]) {
        if (rot && it.noRot) continue;
        const w = (rot ? it.h : it.w) + kerf,
          h = (rot ? it.w : it.h) + kerf;
        if (w <= f.w && h <= f.h) {
          const score = Math.min(f.w - w, f.h - h) + (rot ? 40 : 0);
          if (!best || score < best.score) best = { i, rot, w, h, score };
        }
      }
    });
    if (!best) return false;
    const f = s.free.splice(best.i, 1)[0];
    const d = f.depth || 0;
    const pw = best.w - kerf,
      ph = best.h - kerf;
    s.placed.push({ ...it, x: f.x, y: f.y, pw, ph, rot: best.rot });
    const rw = f.w - best.w,
      rh = f.h - best.h;
    const eindX = Math.min(f.x + f.w, lengte),
      eindY = Math.min(f.y + f.h, breedte);
    const snede = (dir, pos, van, tot, diepte) => s.cuts.push({ dir, pos, van, tot, depth: diepte });
    let r, b;
    if (rw < rh) {
      // eerst over de volle breedte van de vrije rechthoek, daarna naast het stuk
      r = { x: f.x + best.w, y: f.y, w: rw, h: best.h, depth: d + 1 };
      b = { x: f.x, y: f.y + best.h, w: f.w, h: rh, depth: d + 1 };
      if (rh > 0) snede('y', f.y + ph, f.x, eindX, d);
      if (rw > 0) snede('x', f.x + pw, f.y, f.y + ph, d + 1);
    } else {
      r = { x: f.x + best.w, y: f.y, w: rw, h: f.h, depth: d + 1 };
      b = { x: f.x, y: f.y + best.h, w: best.w, h: rh, depth: d + 1 };
      if (rw > 0) snede('x', f.x + pw, f.y, eindY, d);
      if (rh > 0) snede('y', f.y + ph, f.x, f.x + pw, d + 1);
    }
    [r, b].forEach((q) => {
      if (q.w > 0 && q.h > 0) s.free.push(q);
    });
    return true;
  };
  [...its].sort(sorteer).forEach((it) => {
    for (const s of sheets) if (place(s, it)) return;
    const s = { free: [{ x: 0, y: 0, w: lengte + kerf, h: breedte + kerf, depth: 0 }], placed: [], cuts: [] };
    sheets.push(s);
    if (!place(s, it)) throw new Error('past niet: ' + it.name);
  });
  return sheets;
}

// Probeert alle volgordes; minste aantal platen wint, daarna de minst gevulde laatste plaat (grootste restplaat).
function pack(its, opties) {
  let beste = null;
  for (const [naam, sorteer] of VOLGORDES) {
    const sheets = packMet(its, opties, sorteer);
    const laatste = sheets[sheets.length - 1].placed.reduce((a, q) => a + q.area, 0);
    if (
      !beste ||
      sheets.length < beste.sheets.length ||
      (sheets.length === beste.sheets.length && laatste < beste.laatste)
    )
      beste = { sheets, laatste, volgorde: naam };
  }
  beste.sheets.forEach((s) => (s.volgorde = beste.volgorde));
  return beste.sheets;
}

// Zaagsneden van één plaat in uitvoerbare volgorde (grote sneden eerst, dan per deelstuk).
function zaagsneden(sheet) {
  return [...sheet.cuts].sort(
    (a, b) => a.depth - b.depth || (a.dir < b.dir ? -1 : a.dir > b.dir ? 1 : 0) || a.pos - b.pos,
  );
}

module.exports = { pair, maakItems, pack, packMet, zaagsneden, VOLGORDES };
