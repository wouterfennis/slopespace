'use strict';
// Safety net for refactors: cut list, parts list and sheet layout for the default dimensions must not change.
// Deliberate change? Run: npm run test:update
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { dimensions, generate } = require('./helpers');

for (const file of ['cut-list.csv', 'parts-list.csv', 'sheet-layout.csv', 'saw-cuts.csv']) {
  test(`snapshot ${file}`, () => {
    const run = generate(dimensions());
    try {
      assert.strictEqual(run.status, 0, run.stderr);
      const actual = fs.readFileSync(path.join(run.outDir, file), 'utf8');
      const expected = fs.readFileSync(path.join(__dirname, 'snapshot', file), 'utf8');
      assert.strictEqual(
        actual,
        expected,
        `${file} differs from the snapshot (npm run test:update if this is deliberate)`,
      );
    } finally {
      run.cleanUp();
    }
  });
}
