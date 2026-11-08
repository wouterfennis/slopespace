'use strict';
// Translation catalogues: same keys and parameters in every language, every used key exists, no key is unused.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { createTranslator, LOCALES, catalogs } = require('../src/i18n');
const { dimensions, generate, files } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

// All .js files with source code that may call t('...').
function sourceFiles(dir = ROOT, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'example', 'out', 'uitvoer', 'test', 'i18n'].includes(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(p, out);
    else if (entry.name.endsWith('.js') && !p.includes(path.join('scripts', ''))) out.push(p);
  }
  return out;
}

const usedKeys = () => {
  const keys = new Set();
  for (const file of sourceFiles())
    for (const m of fs.readFileSync(file, 'utf8').matchAll(/\bt\(\s*'([\w.]+)'/g)) keys.add(m[1]);
  return keys;
};

test('all languages have exactly the same keys', () => {
  const [first, ...others] = LOCALES;
  for (const other of others) {
    assert.deepStrictEqual(
      Object.keys(catalogs[other]).sort(),
      Object.keys(catalogs[first]).sort(),
      `${other} vs ${first}`,
    );
  }
});

test('all languages use the same parameters per key, and no text is empty', () => {
  const [first, ...others] = LOCALES;
  for (const key of Object.keys(catalogs[first])) {
    assert.ok(catalogs[first][key].trim() !== '', `${first}.${key} is empty`);
    for (const other of others) {
      assert.ok(catalogs[other][key].trim() !== '', `${other}.${key} is empty`);
      assert.deepStrictEqual(
        placeholders(catalogs[other][key]),
        placeholders(catalogs[first][key]),
        `parameters of ${key}`,
      );
    }
  }
});

test('every key used in the source exists, and every key in the catalogue is used', () => {
  const used = usedKeys();
  const defined = new Set(Object.keys(catalogs.en));
  for (const key of used) assert.ok(defined.has(key), `key ${key} is used but not defined`);
  for (const key of defined) assert.ok(used.has(key), `key ${key} is defined but not used`);
});

test('translator: fills parameters, rejects missing keys, parameters and unknown languages', () => {
  const t = createTranslator('en');
  assert.strictEqual(t('cli.open', { file: 'a.html' }), 'Open a.html');
  assert.throws(() => t('does.not.exist'), /Missing translation key/);
  assert.throws(() => t('cli.open', {}), /Missing parameter "file"/);
  assert.throws(() => createTranslator('xx'), /Unknown language/);
});

test('English output: all files are created and nothing is left unfilled', () => {
  const r = generate(dimensions(), ['--lang', 'en']);
  try {
    assert.strictEqual(r.status, 0, r.stderr);
    assert.match(r.stdout, /^Done: 17 pages/);
    for (const f of [...files(r.map, '.svg'), ...files(r.map, '.csv'), ...files(r.map, '.html')]) {
      const text = fs.readFileSync(path.join(r.map, f), 'utf8');
      assert.ok(!/NaN|undefined|Infinity|\{\w+\}/.test(text), `${f} contains NaN/undefined/{param}`);
    }
    const html = fs.readFileSync(path.join(r.map, 'tekeningenboek.html'), 'utf8');
    assert.match(html, /<html lang="en">/);
    assert.match(html, /Assembly sequence/);
  } finally {
    r.cleanUp();
  }
});

test('Dutch output is the default', () => {
  const r = generate(dimensions());
  try {
    assert.strictEqual(r.status, 0, r.stderr);
    assert.match(r.stdout, /^Klaar: 17 bladen/);
    assert.match(fs.readFileSync(path.join(r.map, 'tekeningenboek.html'), 'utf8'), /<html lang="nl">/);
  } finally {
    r.cleanUp();
  }
});

test('an unknown language gives a clean error', () => {
  const r = generate(dimensions(), ['--lang', 'xx']);
  try {
    assert.notStrictEqual(r.status, 0);
    assert.match(r.stderr, /^Error: Unknown language "xx"/);
  } finally {
    r.cleanUp();
  }
});
