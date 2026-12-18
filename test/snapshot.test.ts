// Safety net for refactors: cut list, parts list and sheet layout for the default dimensions must not change.
// Deliberate change? Run: npm run test:update
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { dimensions, generate } from './helpers.ts';

for (const file of ['cut-list.csv', 'parts-list.csv', 'sheet-layout.csv', 'saw-cuts.csv']) {
  test(`snapshot ${file}`, () => {
    const run = generate(dimensions());
    try {
      assert.strictEqual(run.status, 0, run.stderr);
      const actual = fs.readFileSync(path.join(run.outDir, file), 'utf8');
      const expected = fs.readFileSync(path.join(import.meta.dirname, 'snapshot', file), 'utf8');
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
