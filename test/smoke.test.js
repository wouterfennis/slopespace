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
    assert.strictEqual(svgs.length, 16);
    for (const f of ['cut-list.csv', 'sheet-layout.csv', 'parts-list.csv', 'drawing-book.html']) {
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

test('unusable dimensions give an Error: message without a stack trace', () => {
  const r = generate(dimensions(['slides.lengthUpper', 600]));
  try {
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /^Error: dimensions\.json: /);
    assert.doesNotMatch(r.stderr, /\n\s+at /);
  } finally {
    r.cleanUp();
  }
});

test('esc() makes <, >, & and " safe', () => {
  const { esc } = require('../src/svg');
  assert.strictEqual(esc('a<b>&"c"'), 'a&lt;b&gt;&amp;&quot;c&quot;');
});

test('ceiling.flatDepth 0: no top panel, sloped all the way to the front', () => {
  const r = generate(dimensions(['ceiling.flatDepth', 0], ['slides.lengthUpper', 300]));
  try {
    assert.strictEqual(r.status, 0, r.stderr);
    const cut = fs.readFileSync(path.join(r.map, 'cut-list.csv'), 'utf8');
    assert.doesNotMatch(cut, /Top of cabinet/);
    assert.doesNotMatch(cut, /-\d+(\.\d+)?,/, 'negative dimension in the cut list');
    for (const f of fs.readdirSync(r.map)) {
      assert.ok(!/NaN|undefined|Infinity/.test(fs.readFileSync(path.join(r.map, f), 'utf8')), f);
    }
  } finally {
    r.cleanUp();
  }
});

test('ceiling.flatDepth too small for a top panel: clear error with minimum, no negative dimensions', () => {
  const r = generate(dimensions(['ceiling.flatDepth', 20]));
  try {
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /ceiling\.flatDepth \(20 mm\) is too small.*at least \d+ mm, or 0/);
  } finally {
    r.cleanUp();
  }
});

test('ceiling.flatDepth: negative or missing is rejected', () => {
  const r = generate(dimensions(['ceiling.flatDepth', -5]));
  try {
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /ceiling\.flatDepth.*0 or more/);
  } finally {
    r.cleanUp();
  }
});

test('drawers.battens: none by default, stiffening battens everywhere when true', () => {
  const off = generate(dimensions());
  const on = generate(dimensions(['drawers.battens', true]));
  try {
    assert.strictEqual(off.status, 0, off.stderr);
    assert.strictEqual(on.status, 0, on.stderr);
    assert.doesNotMatch(fs.readFileSync(path.join(off.map, 'cut-list.csv'), 'utf8'), /stiffening batten/);
    assert.doesNotMatch(fs.readFileSync(path.join(off.map, 'parts-list.csv'), 'utf8'), /battens/);
    assert.match(fs.readFileSync(path.join(on.map, 'cut-list.csv'), 'utf8'), /stiffening batten,3,/);
    assert.match(fs.readFileSync(path.join(on.map, 'parts-list.csv'), 'utf8'), /drawer bottoms and battens/);
    assert.strictEqual(files(on.map, '.svg').length, 17);
  } finally {
    off.cleanUp();
    on.cleanUp();
  }
});

test('drawers.battens must be true or false', () => {
  const r = generate(dimensions(['drawers.battens', 'yes']));
  try {
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /drawers\.battens.*true or false/);
  } finally {
    r.cleanUp();
  }
});
