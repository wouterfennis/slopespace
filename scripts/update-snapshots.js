// Updates the snapshots with the current output for the default dimensions.
import fs from 'node:fs';
import path from 'node:path';
import { dimensions, generate } from '../test/helpers.js';

const run = generate(dimensions());
if (run.status !== 0) {
  console.error(run.stderr);
  process.exit(1);
}
for (const file of ['cut-list.csv', 'parts-list.csv', 'sheet-layout.csv', 'saw-cuts.csv']) {
  fs.copyFileSync(path.join(run.outDir, file), path.join(import.meta.dirname, '..', 'test', 'snapshot', file));
  console.log(`updated: test/snapshot/${file}`);
}
run.cleanUp();
