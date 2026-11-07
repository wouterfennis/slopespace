'use strict';
const { dim } = require('./svg');
const { maakItems, pack } = require('./nesting');

// ================= nesting =================

// Deelt de onderdelen over platen en registreert de bladen. Geeft { sheets18, sheets9, allSheets } terug.
module.exports = function maakPlaatindeling({ cfg, model, addPage }) {
  const { PLAAT_LENGTE, PLAAT_BREEDTE, ZAAGBREEDTE } = cfg;
  const { parts } = model;

  const opties = { lengte: PLAAT_LENGTE, breedte: PLAAT_BREEDTE, kerf: ZAAGBREEDTE };
  const sheets18 = pack(maakItems(parts, 'multiplex 18', ZAAGBREEDTE), opties),
    sheets9 = pack(maakItems(parts, 'multiplex 9', ZAAGBREEDTE), opties);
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
        `Nerf loopt langs de lengte (${PLAAT_LENGTE} mm) van de plaat. Alleen onderdelen met vrije nerf (${parts
          .filter((p) => p.nerf === 'vrij')
          .map((p) => p.n)
          .join(', ')}) mogen gedraaid zijn. Paren (${parts
          .filter((p) => p.paar)
          .map((p) => p.n)
          .join(', ')}): eerst de schuine lijn zagen.`,
        { anchor: 'start', size: 13, halo: false },
      );
      svg.text(
        ox,
        oy + PLAAT_BREEDTE * sc + 114,
        'Zaagvolgorde: zie zaagsneden.csv (grote sneden eerst; elke snede loopt door tot de rand van het deelstuk).',
        { anchor: 'start', size: 13, halo: false },
      );
    });
  });

  return { sheets18, sheets9, allSheets };
};
