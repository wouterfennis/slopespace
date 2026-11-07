'use strict';
const fs = require('fs');
const path = require('path');
const { zaagsneden } = require('../nesting');

// Rijen -> CSV-tekst (puntkomma, BOM voor Excel, aanhalingstekens waar nodig).
const csv = (rows) =>
  '\uFEFF' +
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

const nerfTekst = (p) => (p.nerf === 'vrij' ? 'vrij' : 'langs lengte');

const zaaglijstRijen = (parts) => [
  ['Nr', 'Onderdeel', 'Aantal', 'Lengte (mm)', 'Breedte (mm)', 'Dikte (mm)', 'Materiaal', 'Nerf', 'Opmerking'],
  ...parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, nerfTekst(p), p.note]),
];

const plaatindelingRijen = (allSheets) => {
  const rijen = [
    ['Plaat', 'Dikte', 'Onderdeel nr', 'Onderdeel', 'x (mm)', 'y (mm)', 'Lengte x (mm)', 'Breedte y (mm)', 'Gedraaid'],
  ];
  allSheets.forEach((sh, si) =>
    [...sh.s.placed]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .forEach((q) => rijen.push([si + 1, sh.mat, q.n, q.name, q.x, q.y, q.pw, q.ph, q.rot ? 'ja' : 'nee'])),
  );
  return rijen;
};

// Zaagsneden per plaat in uitvoerbare volgorde. 'dwars' = over de breedte van de plaat (op x), 'langs' = over de lengte (op y).
const zaagsnedenRijen = (allSheets) => {
  const rijen = [['Plaat', 'Dikte', 'Volgorde', 'Snede', 'Positie (mm)', 'Van (mm)', 'Tot (mm)']];
  allSheets.forEach((sh, si) =>
    zaagsneden(sh.s).forEach((c, i) =>
      rijen.push([si + 1, sh.mat, i + 1, c.dir === 'x' ? 'dwars (op x)' : 'langs (op y)', c.pos, c.van, c.tot]),
    ),
  );
  return rijen;
};

const schrijfCsv = (map, naam, rijen) => fs.writeFileSync(path.join(map, naam), csv(rijen));

module.exports = { csv, zaaglijstRijen, plaatindelingRijen, zaagsnedenRijen, schrijfCsv, nerfTekst };
