'use strict';
const { area } = require('./util');

// Sheet layout without drawing: parts -> sheets with positions and saw cuts.
// All positions in mm from the top-left corner of the sheet (x along the length, y across the width).
// The layout is guillotine: every free rectangle is split off with two through-cuts,
// so every layout can be cut on an ordinary table saw.

// Two identical polygons (rotated 180°) against each other along edge i->j, with a saw kerf between them.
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

// Pieces to place for one material. Grain 'length' (default) may not be rotated, 'free' may.
function makeItems(parts, mat, kerf, t) {
  const r = [];
  parts
    .filter((p) => p.mat === mat)
    .forEach((p) => {
      if (p.pairEdge) {
        const pr = pair(p.poly, p.pairEdge[0], p.pairEdge[1], kerf);
        r.push({
          n: p.n,
          name: t('nesting.pair', { name: p.name }),
          w: pr.w,
          h: pr.h,
          noRot: true,
          shapes: pr.shapes,
          area: 2 * area(p.poly),
        });
      } else
        for (let i = 0; i < p.qty; i++)
          r.push({ n: p.n, name: p.name, w: p.L, h: p.W, noRot: p.grain !== 'free', area: p.L * p.W });
    });
  return r;
}

// Orders in which the pieces are placed; the best result wins (first one on a tie).
const ORDERS = [
  ['area', (a, b) => b.w * b.h - a.w * a.h],
  ['longest side', (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h],
  ['height', (a, b) => b.h - a.h || b.w - a.w],
  ['width', (a, b) => b.w - a.w || b.h - a.h],
];

function packWith(its, { length, width, kerf }, sortBy) {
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
    const endX = Math.min(f.x + f.w, length),
      endY = Math.min(f.y + f.h, width);
    const cut = (dir, pos, from, to, depth) => s.cuts.push({ dir, pos, from, to, depth: depth });
    let r, b;
    if (rw < rh) {
      // first across the full width of the free rectangle, then next to the piece
      r = { x: f.x + best.w, y: f.y, w: rw, h: best.h, depth: d + 1 };
      b = { x: f.x, y: f.y + best.h, w: f.w, h: rh, depth: d + 1 };
      if (rh > 0) cut('y', f.y + ph, f.x, endX, d);
      if (rw > 0) cut('x', f.x + pw, f.y, f.y + ph, d + 1);
    } else {
      r = { x: f.x + best.w, y: f.y, w: rw, h: f.h, depth: d + 1 };
      b = { x: f.x, y: f.y + best.h, w: best.w, h: rh, depth: d + 1 };
      if (rw > 0) cut('x', f.x + pw, f.y, endY, d);
      if (rh > 0) cut('y', f.y + ph, f.x, f.x + pw, d + 1);
    }
    [r, b].forEach((q) => {
      if (q.w > 0 && q.h > 0) s.free.push(q);
    });
    return true;
  };
  [...its].sort(sortBy).forEach((it) => {
    for (const s of sheets) if (place(s, it)) return;
    const s = { free: [{ x: 0, y: 0, w: length + kerf, h: width + kerf, depth: 0 }], placed: [], cuts: [] };
    sheets.push(s);
    if (!place(s, it)) throw new Error('Does not fit: ' + it.name);
  });
  return sheets;
}

// Tries all orders; the fewest sheets wins, then the least filled last sheet (largest offcut).
function pack(its, options) {
  let bestResult = null;
  for (const [name, sortBy] of ORDERS) {
    const sheets = packWith(its, options, sortBy);
    const last = sheets[sheets.length - 1].placed.reduce((a, q) => a + q.area, 0);
    if (
      !bestResult ||
      sheets.length < bestResult.sheets.length ||
      (sheets.length === bestResult.sheets.length && last < bestResult.last)
    )
      bestResult = { sheets, last, order: name };
  }
  bestResult.sheets.forEach((s) => (s.order = bestResult.order));
  return bestResult.sheets;
}

// Saw cuts of one sheet in an executable order (large cuts first, then per sub-piece).
function sawCuts(sheet) {
  return [...sheet.cuts].sort(
    (a, b) => a.depth - b.depth || (a.dir < b.dir ? -1 : a.dir > b.dir ? 1 : 0) || a.pos - b.pos,
  );
}

module.exports = { pair, makeItems, pack, packWith, sawCuts, ORDERS };
