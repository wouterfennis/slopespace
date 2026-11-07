'use strict';
// Vangnet voor refactors: zaaglijst, stuklijst en plaatindeling van de standaardmaten mogen niet veranderen.
// Bewuste wijziging? Draai: npm run test:update
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { maten, genereer } = require('./hulp');

for (const f of ['zaaglijst.csv', 'stuklijst.csv', 'plaatindeling.csv', 'zaagsneden.csv']) {
  test('snapshot ' + f, () => {
    const r = genereer(maten());
    try {
      assert.strictEqual(r.status, 0, r.stderr);
      const nu = fs.readFileSync(path.join(r.map, f), 'utf8');
      const verwacht = fs.readFileSync(path.join(__dirname, 'snapshot', f), 'utf8');
      assert.strictEqual(nu, verwacht, f + ' wijkt af van de snapshot (npm run test:update als dit bewust is)');
    } finally {
      r.opruimen();
    }
  });
}
