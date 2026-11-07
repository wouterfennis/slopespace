'use strict';
// Gebruik: node genereer.js [maten.json] [uitvoermap] [--verbose]
const fs = require('fs');
const path = require('path');
const { laadConfig, maakCfg } = require('./src/config');
const { maakModel } = require('./src/model');
const { maakRegister } = require('./src/pagina');
const plaatindeling = require('./src/plaatindeling');
const { schrijfUitvoer } = require('./src/uitvoer');

// De volgorde van de bladen is de volgorde in dit rijtje (daarna de plaatindeling).
const bladen = [
  require('./src/bladen/overzicht'),
  require('./src/bladen/aanzichten'),
  require('./src/bladen/doorsnede'),
  require('./src/bladen/explosie-kast'),
  require('./src/bladen/explosie-laden'),
  require('./src/bladen/onderdelen'),
];

// Genereert alle bladen en bestanden. Gooit een Error bij onbruikbare maten.
function genereer({ cfgBestand, uitvoerMap, verbose = false }) {
  const cfg = maakCfg(laadConfig(cfgBestand));
  const model = maakModel(cfg);
  const register = maakRegister();
  const ctx = { cfg, model, addPage: register.addPage };
  bladen.forEach((blad) => blad(ctx));
  const nesting = plaatindeling(ctx);
  fs.mkdirSync(uitvoerMap, { recursive: true });
  schrijfUitvoer({ cfg, model, pages: register.pages, nesting, uitvoerMap, verbose });
}

function main(argv) {
  const verbose = argv.includes('--verbose');
  const args = argv.filter((a) => !a.startsWith('--'));
  try {
    genereer({
      cfgBestand: args[0] || path.join(__dirname, 'maten.json'),
      uitvoerMap: args[1] || path.join(__dirname, 'uitvoer'),
      verbose,
    });
  } catch (e) {
    // Foutmeldingen over de maten zijn bedoeld voor de gebruiker: geen stacktrace.
    console.error('Fout: ' + e.message);
    if (process.env.DEBUG) console.error(e.stack);
    process.exit(1);
  }
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { genereer };
