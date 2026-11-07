'use strict';
// Gebruik: node genereer.js [maten.json] [uitvoermap]
// De volgorde van de bladen is de volgorde waarin ze hier worden ingeladen.
try {
  require('./src/bladen/overzicht');
  require('./src/bladen/aanzichten');
  require('./src/bladen/doorsnede');
  require('./src/bladen/explosie-kast');
  require('./src/bladen/explosie-laden');
  require('./src/bladen/onderdelen');
  require('./src/plaatindeling');
  require('./src/uitvoer');
} catch (e) {
  // Foutmeldingen over de maten zijn bedoeld voor de gebruiker: geen stacktrace.
  console.error('Fout: ' + e.message);
  if (process.env.DEBUG) console.error(e.stack);
  process.exit(1);
}
