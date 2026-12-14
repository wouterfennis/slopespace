'use strict';
// Updates the snapshots with the current output for the default dimensions.
const fs = require('node:fs');
const path = require('node:path');
const { dimensions, generate } = require('../test/helpers');

const run = generate(dimensions());
if (run.status !== 0) {
  console.error(run.stderr);
  process.exit(1);
}
for (const file of ['cut-list.csv', 'parts-list.csv', 'sheet-layout.csv', 'saw-cuts.csv']) {
  fs.copyFileSync(path.join(run.outDir, file), path.join(__dirname, '..', 'test', 'snapshot', file));
  console.log(`updated: test/snapshot/${file}`);
}
run.cleanUp();
