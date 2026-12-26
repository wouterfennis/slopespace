// Translation catalogues: same keys and parameters in every language, every used key exists, no key is unused.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createTranslator, LOCALES, catalogs } from '../src/i18n/index.ts';
import { dimensions, generate, files } from './helpers.ts';
import type { MessageKey } from '../src/types.ts';

const ROOT = path.join(import.meta.dirname, '..');
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

// All .js and .ts files with source code that may call t('...').
function sourceFiles(dir = ROOT, out: string[] = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'example', 'out', 'uitvoer', 'test', 'i18n'].includes(entry.name)) {
      continue;
    }
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      sourceFiles(entryPath, out);
    } else if (/\.(js|ts)$/.test(entry.name) && !entryPath.includes(path.join('scripts', ''))) {
      out.push(entryPath);
    }
  }
  return out;
}

// Keys called directly as t('key'), and every quoted string in the source (keys can also be kept in tables).
const usedKeys = () => {
  const called = new Set<string>();
  const quoted = new Set<string>();
  for (const file of sourceFiles()) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/\bt\(\s*'([\w.]+)'/g)) {
      called.add(match[1]);
    }
    for (const match of text.matchAll(/'([\w.]+)'/g)) {
      quoted.add(match[1]);
    }
  }
  return { called, quoted };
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
  for (const key of Object.keys(catalogs[first]) as MessageKey[]) {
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
  const { called, quoted } = usedKeys();
  const defined = new Set(Object.keys(catalogs.en));
  for (const key of called) {
    assert.ok(defined.has(key), `key ${key} is used but not defined`);
  }
  for (const key of defined) {
    assert.ok(quoted.has(key), `key ${key} is defined but not used`);
  }
});

test('translator: fills parameters, rejects missing keys, parameters and unknown languages', () => {
  const t = createTranslator('en');
  assert.strictEqual(t('cli.open', { file: 'a.html' }), 'Open a.html');
  // @ts-expect-error deliberately a key that does not exist
  assert.throws(() => t('does.not.exist'), /Missing translation key/);
  assert.throws(() => t('cli.open', {}), /Missing parameter "file"/);
  assert.throws(() => createTranslator('xx'), /Unknown language/);
  // Names of built-in object properties are not languages either.
  for (const name of ['constructor', 'toString', '__proto__']) {
    assert.throws(() => createTranslator(name), /Unknown language/, name);
  }
});

test('English output: all files are created and nothing is left unfilled', () => {
  const run = generate(dimensions(), ['--lang', 'en']);
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    assert.match(run.stdout, /^Done: 18 pages/);
    for (const file of [...files(run.outDir, '.svg'), ...files(run.outDir, '.csv'), ...files(run.outDir, '.html')]) {
      const text = fs.readFileSync(path.join(run.outDir, file), 'utf8');
      assert.ok(!/NaN|undefined|Infinity|\{\w+\}/.test(text), `${file} contains NaN/undefined/{param}`);
    }
    const html = fs.readFileSync(path.join(run.outDir, 'drawing-book.html'), 'utf8');
    assert.match(html, /<html lang="en">/);
    assert.match(html, /Assembly sequence/);
  } finally {
    run.cleanUp();
  }
});

test('English is the default language', () => {
  const run = generate(dimensions());
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    assert.match(run.stdout, /^Done: 18 pages/);
    assert.ok(fs.existsSync(path.join(run.outDir, 'drawing-book.html')));
  } finally {
    run.cleanUp();
  }
});

test('Dutch output: book and drawings are Dutch, the CSV files stay English', () => {
  const run = generate(dimensions(), ['--lang', 'nl']);
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    assert.match(run.stdout, /^Klaar: 18 bladen/);
    assert.match(fs.readFileSync(path.join(run.outDir, 'tekeningenboek.html'), 'utf8'), /<html lang="nl">/);
    assert.ok(files(run.outDir, '.svg').includes('01-overzicht.svg'));
    const cutList = fs.readFileSync(path.join(run.outDir, 'cut-list.csv'), 'utf8');
    assert.match(cutList, /^\uFEFFNo,Part,Quantity,/);
    assert.match(cutList, /Side wall of cabinet/);
  } finally {
    run.cleanUp();
  }
});

test('an unknown language gives a clean error', () => {
  const run = generate(dimensions(), ['--lang', 'xx']);
  try {
    assert.notStrictEqual(run.status, 0);
    assert.match(run.stderr, /^Error: Unknown language "xx"/);
  } finally {
    run.cleanUp();
  }
});

test('the book and every drawing sheet carry the disclaimer, in the chosen language', () => {
  for (const locale of LOCALES) {
    const t = createTranslator(locale);
    const run = generate(dimensions(), ['--lang', locale]);
    try {
      assert.strictEqual(run.status, 0, run.stderr);
      const book = files(run.outDir, '.html')[0];
      assert.ok(fs.readFileSync(path.join(run.outDir, book), 'utf8').includes(t('site.disclaimer')), locale);
      for (const sheet of files(run.outDir, '.svg')) {
        assert.ok(fs.readFileSync(path.join(run.outDir, sheet), 'utf8').includes(t('frame.disclaimer')), sheet);
      }
    } finally {
      run.cleanUp();
    }
  }
});
