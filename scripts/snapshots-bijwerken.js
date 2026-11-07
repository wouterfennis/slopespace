'use strict';
// Werkt de snapshots bij met de huidige uitvoer van de standaardmaten.
const fs = require('fs');
const path = require('path');
const { maten, genereer } = require('../test/hulp');

const r = genereer(maten());
if (r.status !== 0) {
  console.error(r.stderr);
  process.exit(1);
}
for (const f of ['zaaglijst.csv', 'stuklijst.csv', 'plaatindeling.csv', 'zaagsneden.csv']) {
  fs.copyFileSync(path.join(r.map, f), path.join(__dirname, '..', 'test', 'snapshot', f));
  console.log('bijgewerkt: test/snapshot/' + f);
}
r.opruimen();
