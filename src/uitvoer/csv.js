'use strict';
const fs = require('fs');
const path = require('path');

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

const zaaglijstRijen = (parts) => [
  ['Nr', 'Onderdeel', 'Aantal', 'Lengte (mm)', 'Breedte (mm)', 'Dikte (mm)', 'Materiaal', 'Opmerking'],
  ...parts.map((p) => [p.n, p.name, p.qty, p.L, p.W, p.t, p.mat, p.note]),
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

const schrijfCsv = (map, naam, rijen) => fs.writeFileSync(path.join(map, naam), csv(rijen));

module.exports = { csv, zaaglijstRijen, plaatindelingRijen, schrijfCsv };
