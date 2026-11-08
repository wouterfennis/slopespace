'use strict';
// Labels must stay on the page in every language: English and Dutch texts differ in length, and the labels sit at
// fixed positions. The width is estimated from the number of characters (Arial text averages about 0.5 × font size per character).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { dimensions, generate, files } = require('./helpers');
const { PW } = require('../src/page');

const CHAR_WIDTH = 0.5;
const MARGIN = 12; // the sheet frame

// Plain (not rotated) text elements: { x, anchor, size, text }.
function texts(svg) {
  const found = [];
  const re =
    /<text transform="translate\(([\d.-]+),([\d.-]+)\) rotate\(([\d.-]+)\)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]*)<\/text>/g;
  for (const m of svg.matchAll(re)) {
    if (Number(m[3]) !== 0) continue;
    found.push({ x: Number(m[1]), size: Number(m[4]), anchor: m[5], text: m[6] });
  }
  return found;
}

for (const lang of ['en', 'nl']) {
  test(`labels stay on the page (${lang})`, () => {
    const r = generate(dimensions(), ['--lang', lang]);
    try {
      assert.strictEqual(r.status, 0, r.stderr);
      const problems = [];
      for (const f of files(r.map, '.svg')) {
        for (const { x, size, anchor, text } of texts(fs.readFileSync(path.join(r.map, f), 'utf8'))) {
          const width = text.length * size * CHAR_WIDTH;
          const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
          if (left < MARGIN || left + width > PW - MARGIN)
            problems.push(`${f}: "${text.slice(0, 50)}" (${Math.round(left)}..${Math.round(left + width)})`);
        }
      }
      assert.deepStrictEqual(problems, []);
    } finally {
      r.cleanUp();
    }
  });
}
