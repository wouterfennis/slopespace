'use strict';
const { area } = require('./util');
const { dim } = require('./svg');

// ================= nesting =================

// Deelt de onderdelen over platen en registreert de bladen. Geeft { sheets18, sheets9, allSheets } terug.
module.exports = function maakPlaatindeling({ cfg, model, addPage }) {
  const { PLAAT_LENGTE, PLAAT_BREEDTE, ZAAGBREEDTE } = cfg;
  const { parts, nr } = model;

  function pair(poly, i, j) {
    const sx = poly[i][0] + poly[j][0],
      sy = poly[i][1] + poly[j][1];
    let B = poly.map((p) => [sx - p[0], sy - p[1]]);
    const dx = poly[j][0] - poly[i][0],
      dy = poly[j][1] - poly[i][1],
      l = Math.hypot(dx, dy);
    let nx = dy / l,
      ny = -dx / l;
    const cen = (pts) => [
      pts.reduce((a, p) => a + p[0], 0) / pts.length,
      pts.reduce((a, p) => a + p[1], 0) / pts.length,
    ];
    const cA = cen(poly),
      cB = cen(B);
    if (nx * (cB[0] - cA[0]) + ny * (cB[1] - cA[1]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    B = B.map((p) => [p[0] + nx * ZAAGBREEDTE, p[1] + ny * ZAAGBREEDTE]);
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
        if (p.paar) {
          const pr = pair(p.poly, p.paar[0], p.paar[1]);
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
          const w = (rot ? it.h : it.w) + ZAAGBREEDTE,
            h = (rot ? it.w : it.h) + ZAAGBREEDTE;
          if (w <= f.w && h <= f.h) {
            const score = Math.min(f.w - w, f.h - h) + (rot ? 40 : 0);
            if (!best || score < best.score) best = { i, rot, w, h, score };
          }
        }
      });
      if (!best) return false;
      const f = s.free.splice(best.i, 1)[0];
      s.placed.push({ ...it, x: f.x, y: f.y, pw: best.w - ZAAGBREEDTE, ph: best.h - ZAAGBREEDTE, rot: best.rot });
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
        const s = { free: [{ x: 0, y: 0, w: PLAAT_LENGTE + ZAAGBREEDTE, h: PLAAT_BREEDTE + ZAAGBREEDTE }], placed: [] };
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
      pct = Math.round((used / (PLAAT_LENGTE * PLAAT_BREEDTE)) * 100);
    sh.pct = pct;
    addPage(`Plaatindeling ${si + 1}/${allSheets.length} (${sh.mat})`, '1:1,8', (svg) => {
      const sc = Math.min(0.55, 1360 / PLAAT_LENGTE, 700 / PLAAT_BREEDTE),
        ox = 40,
        oy = 110;
      svg.text(
        ox,
        oy - 40,
        `Plaat ${si + 1}: multiplex ${sh.mat} · ${PLAAT_LENGTE} × ${PLAAT_BREEDTE} mm · zaagbreedte ${ZAAGBREEDTE} mm · benut ${pct}%`,
        { anchor: 'start', size: 16, weight: 'bold', halo: false },
      );
      svg.rect(ox, oy, PLAAT_LENGTE * sc, PLAAT_BREEDTE * sc, { fill: '#f1f1f1', sw: 1.5 });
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
      dim(svg, ox, oy + PLAAT_BREEDTE * sc, ox + PLAAT_LENGTE * sc, oy + PLAAT_BREEDTE * sc, 24, String(PLAAT_LENGTE));
      dim(svg, ox + PLAAT_LENGTE * sc, oy, ox + PLAAT_LENGTE * sc, oy + PLAAT_BREEDTE * sc, -24, String(PLAAT_BREEDTE));
      svg.text(
        ox,
        oy + PLAAT_BREEDTE * sc + 70,
        'Nummers verwijzen naar de onderdelenlijst. Coordinaten linksboven per onderdeel staan in plaatindeling.csv.',
        { anchor: 'start', size: 13, halo: false },
      );
      svg.text(
        ox,
        oy + PLAAT_BREEDTE * sc + 92,
        `Nerf: onderdelen met "(gedraaid)" hebben nerf dwars; voorpanelen (${nr('voorpaneelOnder')}, ${nr('voorpaneelBoven')}) en trapeziumparen zijn niet gedraaid. Trapeziumparen: eerst de schuine lijn zagen.`,
        { anchor: 'start', size: 13, halo: false },
      );
    });
  });

  return { sheets18, sheets9, allSheets };
};
