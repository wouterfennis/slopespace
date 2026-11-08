'use strict';
// Every variation of the dimensions must succeed without NaN, or give a clean "Fout:" message. This would have caught the crow() bug.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { dimensions, generate } = require('./helpers');

const reeks = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const variants = [
  ...reeks(250, 360, 5).map((v) => ['slides.lengthUpper', v]),
  ...reeks(200, 340, 20).map((v) => ['layout.lowerCompartmentHeight', v]),
  ...reeks(30, 300, 30).map((v) => ['ceiling.flatDepth', v]),
  ...reeks(1500, 1700, 50).map((v) => ['installation.width', v]),
];

for (const [keyPath, value] of variants) {
  test(`${keyPath} = ${value}`, () => {
    const r = generate(dimensions([keyPath, value]));
    try {
      if (r.status === 0) {
        for (const f of fs.readdirSync(r.map)) {
          const label = fs.readFileSync(path.join(r.map, f), 'utf8');
          assert.ok(!/NaN|undefined|Infinity/.test(label), f + ' contains NaN/undefined/Infinity');
        }
      } else {
        assert.strictEqual(r.status, 1);
        assert.match(r.stderr, /^Fout: /, r.stderr.slice(0, 300));
        assert.doesNotMatch(r.stderr, /\n\s+at /, 'stack trace in error message');
      }
    } finally {
      r.cleanUp();
    }
  });
}
