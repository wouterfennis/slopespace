'use strict';
const fs = require('fs');

// Pre-English key names (maten.json) and their current names.
const LEGACY_KEYS = [
  ['inbouwruimte.breedte', 'installation.width'],
  ['inbouwruimte.hoogte', 'installation.height'],
  ['inbouwruimte.diepte', 'installation.depth'],
  ['project.datum', 'project.date'],
  ['plafond.vlakDiepte', 'ceiling.flatDepth'],
  ['indeling.hoogteOnderVak', 'layout.lowerCompartmentHeight'],
  ['geleiders.lengteOnder', 'slides.lengthLower'],
  ['geleiders.lengteBoven', 'slides.lengthUpper'],
  ['geleiders.speling', 'slides.clearance'],
  ['plaat.lengte', 'sheet.length'],
  ['plaat.breedte', 'sheet.width'],
  ['plaat.zaagbreedte', 'sheet.kerf'],
];

const getAt = (obj, keyPath) => keyPath.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setAt(obj, keyPath, value) {
  const keys = keyPath.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => (o[k] ??= {}), obj)[last] = value;
}

// Converts the old Dutch keys to the English ones, in place. Returns the old key paths that were found.
function upgradeLegacyKeys(config) {
  const found = [];
  for (const [oldPath, newPath] of LEGACY_KEYS) {
    const value = getAt(config, oldPath);
    if (value === undefined) continue;
    if (getAt(config, newPath) === undefined) setAt(config, newPath, value);
    found.push(oldPath);
  }
  return found;
}

// Reads and validates the dimensions file. Writes nothing and does not read process.argv.
function loadConfig(file) {
  const config = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const legacy = upgradeLegacyKeys(config);
  if (legacy.length)
    console.warn(
      `Waarschuwing: ${file} gebruikt oude Nederlandse sleutels (${legacy.join(', ')}); hernoem ze naar de Engelse namen, zie dimensions.json.`,
    );
  validate(config);
  return config;
}

function validate(c) {
  const field = (obj, keyPath) => {
    const v = keyPath.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
    if (typeof v !== 'number' || !isFinite(v) || v <= 0)
      throw new Error('dimensions.json: "' + keyPath + '" ontbreekt of is geen positief getal');
    return v;
  };
  [
    'installation.width',
    'installation.height',
    'installation.depth',
    'ceiling.flatDepth',
    'layout.lowerCompartmentHeight',
    'slides.lengthLower',
    'slides.lengthUpper',
    'slides.clearance',
    'sheet.length',
    'sheet.width',
    'sheet.kerf',
  ].forEach((p) => field(c, p));
  if (c.project !== undefined && c.project.date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(c.project.date))
    throw new Error('dimensions.json: "project.date" moet de vorm JJJJ-MM-DD hebben');
  if (c.ceiling.flatDepth >= c.installation.depth)
    throw new Error('dimensions.json: ceiling.flatDepth moet kleiner zijn dan installation.depth');
  if (c.layout.lowerCompartmentHeight >= c.installation.height - 2 - 54)
    throw new Error('dimensions.json: layout.lowerCompartmentHeight laat geen ruimte voor het bovenste vak');
}

// Derived input values used by the rest of the code.
function makeCfg(config) {
  return {
    config,
    IN: { B: config.installation.width, H: config.installation.height, D: config.installation.depth },
    FLAT_DEPTH: config.ceiling.flatDepth,
    SLIDE_LENGTH_LOWER: config.slides.lengthLower,
    SLIDE_LENGTH_UPPER: config.slides.lengthUpper,
    SLIDE_CLEARANCE: config.slides.clearance,
    SHEET_LENGTH: config.sheet.length,
    SHEET_WIDTH: config.sheet.width,
    KERF: config.sheet.kerf,
    // Date in the sheet frame: from dimensions.json (project.date), otherwise today.
    DATE: (config.project && config.project.date) || new Date().toISOString().slice(0, 10),
  };
}

module.exports = { loadConfig, validate, makeCfg, upgradeLegacyKeys };
