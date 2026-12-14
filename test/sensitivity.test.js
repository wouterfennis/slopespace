'use strict';
// Every variation of the dimensions must succeed without NaN, or give a clean "Error:" message. This would have caught the bug where cornerScrewPositions() divided by zero.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { dimensions, generate } = require('./helpers');

const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const variants = [
  ...range(250, 360, 5).map((v) => ['slides.lengthUpper', v]),
  ...range(200, 340, 20).map((v) => ['layout.lowerCompartmentHeight', v]),
  ...[0, 20, 40, 70, 100, 130, 160, 190, 220, 250, 280].map((v) => ['ceiling.flatDepth', v]),
  ...range(1500, 1700, 50).map((v) => ['installation.width', v]),
];

for (const [keyPath, value] of variants) {
  test(`${keyPath} = ${value}`, () => {
    const run = generate(dimensions([keyPath, value]));
    try {
      if (run.status === 0) {
        for (const file of fs.readdirSync(run.outDir)) {
          const label = fs.readFileSync(path.join(run.outDir, file), 'utf8');
          assert.ok(!/NaN|undefined|Infinity/.test(label), file + ' contains NaN/undefined/Infinity');
        }
      } else {
        assert.strictEqual(run.status, 1);
        assert.match(run.stderr, /^Error: /, run.stderr.slice(0, 300));
        assert.doesNotMatch(run.stderr, /\n\s+at /, 'stack trace in error message');
      }
    } finally {
      run.cleanUp();
    }
  });
}
