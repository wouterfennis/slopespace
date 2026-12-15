'use strict';
// The logo: the committed files in docs/branding are what scripts/build-logo.js produces from src/logo.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { buildLogo, DIR } = require('../scripts/build-logo');
const { inlineMark } = require('../src/logo');
const { dimensions, generate, files } = require('./helpers');

test('docs/branding is up to date with the mark (run npm run logo after a change)', () => {
  for (const [name, content] of Object.entries(buildLogo())) {
    assert.strictEqual(fs.readFileSync(path.join(DIR, name), 'utf8'), content, name);
  }
});

test('the inline mark follows the page colours and carries the given label', () => {
  const svg = inlineMark('Slopespace');
  assert.match(svg, /role="img" aria-label="Slopespace"/);
  assert.match(svg, /var\(--acc\)/);
  assert.match(svg, /var\(--fg\)/);
  // no fixed colours outside the mask that cuts out the handles
  assert.doesNotMatch(svg.replace(/<mask[\s\S]*?<\/mask>/, ''), /#[0-9a-f]{3,6}\b/i);
});

test('every page of the drawing book carries the mark, each with its own mask', () => {
  const run = generate(dimensions());
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    const html = fs.readFileSync(path.join(run.outDir, 'drawing-book.html'), 'utf8');
    const pages = html.split('<div class="page').slice(1);
    assert.ok(pages.length > 3);
    for (const page of pages) {
      assert.match(page, /role="img" aria-label="Slopespace"/);
    }
    const maskIds = [...html.matchAll(/<mask id="([^"]+)"/g)].map((match) => match[1]);
    assert.strictEqual(maskIds.length, pages.length);
    assert.strictEqual(new Set(maskIds).size, maskIds.length);
    for (const sheet of files(run.outDir, '.svg')) {
      assert.match(fs.readFileSync(path.join(run.outDir, sheet), 'utf8'), /aria-label="Slopespace"/, sheet);
    }
  } finally {
    run.cleanUp();
  }
});
