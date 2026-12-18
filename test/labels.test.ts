// Labels must stay on the page in every language: English and Dutch texts differ in length, and the labels sit at
// fixed positions. The width is estimated from the number of characters (Arial text averages about 0.5 × font size per character).
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { dimensions, generate, files } from './helpers.ts';
import { PAGE_WIDTH } from '../src/page.ts';

const CHAR_WIDTH = 0.5;
const MARGIN = 12; // the sheet frame
// Part of the text width that lies left of x, per SVG text-anchor.
const LEFT_SHARE = { start: 0, middle: 0.5, end: 1 };

// Plain (not rotated) text elements: { x, anchor, size, text }.
function texts(svg: string) {
  const found: { x: number; size: number; anchor: string; text: string }[] = [];
  const pattern =
    /<text transform="translate\(([\d.-]+),([\d.-]+)\) rotate\(([\d.-]+)\)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]*)<\/text>/g;
  for (const match of svg.matchAll(pattern)) {
    if (Number(match[3]) !== 0) {
      continue;
    }
    found.push({ x: Number(match[1]), size: Number(match[4]), anchor: match[5], text: match[6] });
  }
  return found;
}

for (const lang of ['en', 'nl']) {
  test(`labels stay on the page (${lang})`, () => {
    const run = generate(dimensions(), ['--lang', lang]);
    try {
      assert.strictEqual(run.status, 0, run.stderr);
      const problems: string[] = [];
      for (const file of files(run.outDir, '.svg')) {
        for (const { x, size, anchor, text } of texts(fs.readFileSync(path.join(run.outDir, file), 'utf8'))) {
          assert.ok(anchor in LEFT_SHARE, `${file}: unknown text-anchor "${anchor}"`);
          const width = text.length * size * CHAR_WIDTH;
          const left = x - width * LEFT_SHARE[anchor as keyof typeof LEFT_SHARE];
          if (left < MARGIN || left + width > PAGE_WIDTH - MARGIN) {
            problems.push(`${file}: "${text.slice(0, 50)}" (${Math.round(left)}..${Math.round(left + width)})`);
          }
        }
      }
      assert.deepStrictEqual(problems, []);
    } finally {
      run.cleanUp();
    }
  });
}
