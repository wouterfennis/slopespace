'use strict';
// Updates the snapshots with the current output for the default dimensions.
const fs = require('fs');
const path = require('path');
const { dimensions, generate } = require('../test/helpers');

const r = generate(dimensions());
if (r.status !== 0) {
  console.error(r.stderr);
  process.exit(1);
}
for (const f of ['zaaglijst.csv', 'stuklijst.csv', 'plaatindeling.csv', 'zaagsneden.csv']) {
  fs.copyFileSync(path.join(r.map, f), path.join(__dirname, '..', 'test', 'snapshot', f));
  console.log('bijgewerkt: test/snapshot/' + f);
}
r.cleanUp();
