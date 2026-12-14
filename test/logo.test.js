'use strict';
// The logo: the committed files in docs/branding are what scripts/build-logo.js produces from site/logo.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { buildLogo, DIR } = require('../scripts/build-logo');
const { inlineMark } = require('../site/logo');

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
