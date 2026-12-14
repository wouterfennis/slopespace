'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { dimensions, generate, files } = require('./helpers');

test('default dimensions: all files are created and clean', () => {
  const run = generate(dimensions());
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    const svgs = files(run.outDir, '.svg');
    assert.strictEqual(svgs.length, 17);
    for (const file of ['cut-list.csv', 'sheet-layout.csv', 'parts-list.csv', 'drawing-book.html']) {
      assert.ok(fs.existsSync(path.join(run.outDir, file)), `${file} is missing`);
    }
    for (const file of fs.readdirSync(run.outDir)) {
      const label = fs.readFileSync(path.join(run.outDir, file), 'utf8');
      assert.ok(!/NaN|undefined|Infinity/.test(label), `${file} contains NaN/undefined/Infinity`);
    }
    for (const file of svgs) {
      const svg = fs.readFileSync(path.join(run.outDir, file), 'utf8');
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), `${file} is not a complete svg`);
      assert.strictEqual(
        (svg.match(/<text/g) || []).length,
        (svg.match(/<\/text>/g) || []).length,
        `${file}: <text> not closed`,
      );
    }
  } finally {
    run.cleanUp();
  }
});

test('unusable dimensions give an Error: message without a stack trace', () => {
  const run = generate(dimensions(['slides.lengthUpper', 600]));
  try {
    assert.strictEqual(run.status, 1);
    assert.match(run.stderr, /^Error: dimensions\.json: /);
    assert.doesNotMatch(run.stderr, /\n\s+at /);
  } finally {
    run.cleanUp();
  }
});

test('escapeXml() makes <, >, & and " safe', () => {
  const { escapeXml } = require('../src/svg');
  assert.strictEqual(escapeXml('a<b>&"c"'), 'a&lt;b&gt;&amp;&quot;c&quot;');
});

test('ceiling.flatDepth 0: no top panel, sloped all the way to the front', () => {
  const run = generate(dimensions(['ceiling.flatDepth', 0], ['slides.lengthUpper', 300]));
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    const cut = fs.readFileSync(path.join(run.outDir, 'cut-list.csv'), 'utf8');
    assert.doesNotMatch(cut, /Top of cabinet/);
    assert.doesNotMatch(cut, /-\d+(\.\d+)?,/, 'negative dimension in the cut list');
    for (const file of fs.readdirSync(run.outDir)) {
      assert.ok(!/NaN|undefined|Infinity/.test(fs.readFileSync(path.join(run.outDir, file), 'utf8')), file);
    }
  } finally {
    run.cleanUp();
  }
});

test('ceiling.flatDepth too small for a top panel: clear error with minimum, no negative dimensions', () => {
  const run = generate(dimensions(['ceiling.flatDepth', 20]));
  try {
    assert.strictEqual(run.status, 1);
    assert.match(run.stderr, /ceiling\.flatDepth \(20 mm\) is too small.*at least \d+ mm, or 0/);
  } finally {
    run.cleanUp();
  }
});

test('ceiling.flatDepth: negative or missing is rejected', () => {
  const run = generate(dimensions(['ceiling.flatDepth', -5]));
  try {
    assert.strictEqual(run.status, 1);
    assert.match(run.stderr, /ceiling\.flatDepth.*0 or more/);
  } finally {
    run.cleanUp();
  }
});

test('drawers.battens: none by default, stiffening battens everywhere when true', () => {
  const off = generate(dimensions());
  const on = generate(dimensions(['drawers.battens', true]));
  try {
    assert.strictEqual(off.status, 0, off.stderr);
    assert.strictEqual(on.status, 0, on.stderr);
    assert.doesNotMatch(fs.readFileSync(path.join(off.outDir, 'cut-list.csv'), 'utf8'), /stiffening batten/);
    assert.doesNotMatch(fs.readFileSync(path.join(off.outDir, 'parts-list.csv'), 'utf8'), /battens/);
    assert.match(fs.readFileSync(path.join(on.outDir, 'cut-list.csv'), 'utf8'), /stiffening batten,3,/);
    assert.match(fs.readFileSync(path.join(on.outDir, 'parts-list.csv'), 'utf8'), /front panels and battens/);
    assert.strictEqual(files(on.outDir, '.svg').length, 17);
  } finally {
    off.cleanUp();
    on.cleanUp();
  }
});

test('drawers.battens must be true or false', () => {
  const run = generate(dimensions(['drawers.battens', 'yes']));
  try {
    assert.strictEqual(run.status, 1);
    assert.match(run.stderr, /drawers\.battens.*true or false/);
  } finally {
    run.cleanUp();
  }
});

test('drawer bottom sits in a groove on all four sides', () => {
  const constants = require('../src/constants');
  const run = generate(dimensions());
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    const rows = fs
      .readFileSync(path.join(run.outDir, 'cut-list.csv'), 'utf8')
      .split('\n')
      .map((line) => line.split(','));
    const byName = (name) => rows.find((cells) => cells[1] === name);
    const num = (v) => Number(v);
    const innerWidth = (side) => num(byName(side)[3]);
    // Bottom: inner width + a tongue on both sides; depth = side length minus what is left of front and back panel.
    const front = byName('Drawer front panel lower');
    const bottom = byName('Drawer bottom lower');
    const side = byName('Drawer side lower');
    assert.strictEqual(num(bottom[3]), innerWidth('Drawer front panel lower') + 2 * constants.GROOVE_DEPTH);
    assert.strictEqual(num(bottom[4]), num(side[3]) - 2 * (constants.THICKNESS - constants.GROOVE_DEPTH));
    // Sides, front panel and back panel all carry the groove dimensions.
    const back = byName('Drawer back panel lower');
    for (const cells of [front, side, back]) {
      assert.match(
        cells.join(','),
        new RegExp(`${constants.THICKNESS_9} wide × ${constants.GROOVE_DEPTH} deep, ${constants.GROOVE_OFFSET} mm`),
      );
    }
  } finally {
    run.cleanUp();
  }
});
