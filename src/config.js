'use strict';
const fs = require('fs');
const path = require('path');

const VERBOSE = process.argv.includes('--verbose');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const CFGFILE = args[0] || path.join(__dirname, '..', 'maten.json');
const OUT = args[1] || path.join(__dirname, '..', 'uitvoer');
const config = JSON.parse(fs.readFileSync(CFGFILE, 'utf8').replace(/^\uFEFF/, ''));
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
  if (c.project !== undefined && c.project.datum !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(c.project.datum))
    throw new Error('maten.json: "project.datum" moet de vorm JJJJ-MM-DD hebben');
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
// Datum in het bladkader: uit maten.json (project.datum), anders vandaag.
const DATUM = (config.project && config.project.datum) || new Date().toISOString().slice(0, 10);
fs.mkdirSync(OUT, { recursive: true });

module.exports = { VERBOSE, DATUM, OUT, config, IN, VLAK, SLOW, SUP, GCLR, SWd, SHt, KERF };
