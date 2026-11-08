'use strict';
// PDF output: finding the browser, command line arguments, errors, and (when a browser exists) a real PDF.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { renderPdf, findChromium, buildArgs } = require('../src/output/pdf');
const { createTranslator } = require('../src/i18n');
const { dimensions, generate } = require('./helpers');

const t = createTranslator('en');

test('findChromium: CHROMIUM_PATH wins, then PATH, then well-known Windows locations', () => {
  const exists = (p) => p === '/opt/c' || p === path.join('/usr/bin', 'chromium');
  assert.strictEqual(
    findChromium({ env: { CHROMIUM_PATH: '/opt/c', PATH: '/usr/bin' }, platform: 'linux', exists }),
    '/opt/c',
  );
  assert.strictEqual(findChromium({ env: { CHROMIUM_PATH: '/missing' }, platform: 'linux', exists }), null);
  assert.strictEqual(
    findChromium({ env: { PATH: '/bin' + path.delimiter + '/usr/bin' }, platform: 'linux', exists }),
    path.join('/usr/bin', 'chromium'),
  );
  const edge = path.join('/pf', 'Microsoft/Edge/Application/msedge.exe');
  assert.strictEqual(
    findChromium({ env: { ProgramFiles: '/pf', PATH: '' }, platform: 'win32', exists: (p) => p === edge }),
    edge,
  );
  assert.strictEqual(findChromium({ env: { PATH: '/bin' }, platform: 'linux', exists: () => false }), null);
});

test('buildArgs: fixed flags, file URL of our own HTML, no user input in flags', () => {
  const args = buildArgs({ htmlFile: path.resolve('a b', 'book.html'), pdfFile: '/x/book.pdf', profileDir: '/tmp/p' });
  assert.ok(args.includes('--headless') && args.includes('--no-pdf-header-footer') && args.includes('--no-sandbox'));
  assert.ok(args.includes('--print-to-pdf=/x/book.pdf') && args.includes('--user-data-dir=/tmp/p'));
  assert.match(args.at(-1), /^file:\/\/.*a%20b\/book\.html$/);
});

test('renderPdf: clear errors without Chromium, on failure, on timeout and when no file appears', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-pdf-'));
  const pdfFile = path.join(dir, 'b.pdf');
  const run = (chromium, execFile) => renderPdf({ htmlFile: path.join(dir, 'b.html'), pdfFile, t, chromium, execFile });
  try {
    await assert.rejects(run(null), /No Chromium found/);
    await assert.rejects(
      run('x', (c, a, o, cb) => cb(new Error('exit 1\nstack'))),
      /Could not create the PDF: exit 1$/,
    );
    await assert.rejects(
      run('x', (c, a, o, cb) => cb(Object.assign(new Error('x'), { killed: true }))),
      /timed out/,
    );
    await assert.rejects(
      run('x', (c, a, o, cb) => cb(null)),
      /did not write a file/,
    );
    let seen;
    await run('x', (c, a, o, cb) => {
      seen = { c, o };
      fs.writeFileSync(pdfFile, '%PDF');
      cb(null);
    });
    assert.strictEqual(seen.c, 'x');
    assert.strictEqual(seen.o.timeout, 60000);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('renderPdf: removes stale and partial files so they never pass for a result', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-pdf-'));
  const pdfFile = path.join(dir, 'b.pdf');
  const run = (execFile) => renderPdf({ htmlFile: path.join(dir, 'b.html'), pdfFile, t, chromium: 'x', execFile });
  try {
    fs.writeFileSync(pdfFile, 'stale');
    await assert.rejects(
      run((c, a, o, cb) => cb(null)),
      /did not write a file/,
    );
    assert.ok(!fs.existsSync(pdfFile));
    await assert.rejects(
      run((c, a, o, cb) => {
        fs.writeFileSync(pdfFile, '%PDF partial');
        cb(Object.assign(new Error('x'), { killed: true }));
      }),
      /timed out/,
    );
    assert.ok(!fs.existsSync(pdfFile));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI --pdf without Chromium fails with a message, not a stack trace', () => {
  const r = generate(dimensions(), ['--pdf'], { CHROMIUM_PATH: path.join(os.tmpdir(), 'no-such-browser'), PATH: '' });
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /^Error: No Chromium found/);
  assert.doesNotMatch(r.stderr, /\n\s+at /);
  r.cleanUp();
});

test(
  'integration: real PDF has sheets + 2 text pages, A3 landscape (skipped without Chromium)',
  { skip: !findChromium() },
  () => {
    const r = generate(dimensions(), ['--pdf']);
    try {
      assert.strictEqual(r.status, 0, r.stderr);
      const pdf = fs.readFileSync(path.join(r.map, 'drawing-book.pdf')).toString('latin1');
      const pages = pdf.match(/\/Type\s*\/Page[^s]/g) || [];
      const svgs = fs.readdirSync(r.map).filter((f) => f.endsWith('.svg')).length;
      assert.strictEqual(pages.length, svgs + 2);
      for (const box of pdf.match(/\/MediaBox\s*\[[^\]]*\]/g)) {
        const [w, h] = box
          .match(/[\d.]+/g)
          .map(Number)
          .slice(-2);
        assert.ok(Math.abs(w - 1190.55) < 3 && Math.abs(h - 841.89) < 3, box);
      }
    } finally {
      r.cleanUp();
    }
  },
);
