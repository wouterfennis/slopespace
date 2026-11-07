'use strict';
const fs = require('fs');
const path = require('path');

const CFGFILE = process.argv[2] || path.join(__dirname, '..', 'maten.json');
const OUT = process.argv[3] || path.join(__dirname, '..', 'uitvoer');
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

module.exports = { OUT, config, IN, VLAK, SLOW, SUP, GCLR, SWd, SHt, KERF };
