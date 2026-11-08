'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { dimensions, generate, files } = require('./helpers');

test('default dimensions: all files are created and clean', () => {
  const r = generate(dimensions());
  try {
    assert.strictEqual(r.status, 0, r.stderr);
    const svgs = files(r.map, '.svg');
    assert.strictEqual(svgs.length, 17);
    for (const f of ['zaaglijst.csv', 'plaatindeling.csv', 'stuklijst.csv', 'tekeningenboek.html']) {
      assert.ok(fs.existsSync(path.join(r.map, f)), f + ' is missing');
    }
    for (const f of fs.readdirSync(r.map)) {
      const label = fs.readFileSync(path.join(r.map, f), 'utf8');
      assert.ok(!/NaN|undefined|Infinity/.test(label), f + ' contains NaN/undefined/Infinity');
    }
    for (const f of svgs) {
      const s = fs.readFileSync(path.join(r.map, f), 'utf8');
      assert.ok(s.startsWith('<svg') && s.endsWith('</svg>'), f + ' is not a complete svg');
      assert.strictEqual(
        (s.match(/<text/g) || []).length,
        (s.match(/<\/text>/g) || []).length,
        f + ': <text> not closed',
      );
    }
  } finally {
    r.cleanUp();
  }
});

test('unusable dimensions give a Fout: message without a stack trace', () => {
  const r = generate(dimensions(['slides.lengthUpper', 600]));
  try {
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /^Fout: dimensions\.json: /);
    assert.doesNotMatch(r.stderr, /\n\s+at /);
  } finally {
    r.cleanUp();
  }
});

test('esc() makes <, >, & and " safe', () => {
  const { esc } = require('../src/svg');
  assert.strictEqual(esc('a<b>&"c"'), 'a&lt;b&gt;&amp;&quot;c&quot;');
});
