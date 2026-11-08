'use strict';
// Safety net for refactors: cut list, parts list and sheet layout for the default dimensions must not change.
// Deliberate change? Run: npm run test:update
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { dimensions, generate } = require('./helpers');

for (const f of ['zaaglijst.csv', 'stuklijst.csv', 'plaatindeling.csv', 'zaagsneden.csv']) {
  test('snapshot ' + f, () => {
    const r = generate(dimensions());
    try {
      assert.strictEqual(r.status, 0, r.stderr);
      const actual = fs.readFileSync(path.join(r.map, f), 'utf8');
      const expected = fs.readFileSync(path.join(__dirname, 'snapshot', f), 'utf8');
      assert.strictEqual(
        actual,
        expected,
        f + ' differs from the snapshot (npm run test:update if this is deliberate)',
      );
    } finally {
      r.cleanUp();
    }
  });
}
