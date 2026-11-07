'use strict';
const fs = require('fs');

// maten.json inlezen en controleren. Schrijft niets en leest geen process.argv.
function laadConfig(bestand) {
  const config = JSON.parse(fs.readFileSync(bestand, 'utf8').replace(/^\uFEFF/, ''));
  valideer(config);
  return config;
}

function valideer(c) {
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
}

// Afgeleide invoermaten die de rest van de code gebruikt.
function maakCfg(config) {
  return {
    config,
    IN: { B: config.inbouwruimte.breedte, H: config.inbouwruimte.hoogte, D: config.inbouwruimte.diepte },
    VLAK: config.plafond.vlakDiepte,
    GELEIDER_ONDER: config.geleiders.lengteOnder,
    GELEIDER_BOVEN: config.geleiders.lengteBoven,
    GELEIDER_SPELING: config.geleiders.speling,
    PLAAT_LENGTE: config.plaat.lengte,
    PLAAT_BREEDTE: config.plaat.breedte,
    ZAAGBREEDTE: config.plaat.zaagbreedte,
    // Datum in het bladkader: uit maten.json (project.datum), anders vandaag.
    DATUM: (config.project && config.project.datum) || new Date().toISOString().slice(0, 10),
  };
}

module.exports = { laadConfig, valideer, maakCfg };
