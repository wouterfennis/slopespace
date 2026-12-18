// PDF output: finding the browser, command line arguments, errors, and (when a browser exists) a real PDF.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderPdf, findChromium, buildArgs } from '../src/output/pdf.ts';
import { createTranslator } from '../src/i18n/index.ts';
import { dimensions, generate } from './helpers.ts';

// The tests replace execFile with a fake that only calls back.
type ExecFile = NonNullable<Parameters<typeof renderPdf>[0]['execFile']>;
type FakeExecFile = (
  command: string,
  args: string[],
  options: { timeout?: number },
  callback: (error: Error | null) => void,
) => unknown;

const t = createTranslator('en');

test('findChromium: CHROMIUM_PATH wins, then PATH, then well-known Windows locations', () => {
  const exists = (candidate: string) => candidate === '/opt/c' || candidate === path.join('/usr/bin', 'chromium');
  assert.strictEqual(
    findChromium({ env: { CHROMIUM_PATH: '/opt/c', PATH: '/usr/bin' }, platform: 'linux', exists }),
    '/opt/c',
  );
  assert.strictEqual(findChromium({ env: { CHROMIUM_PATH: '/missing' }, platform: 'linux', exists }), null);
  assert.strictEqual(
    findChromium({ env: { PATH: `/bin${path.delimiter}/usr/bin` }, platform: 'linux', exists }),
    path.join('/usr/bin', 'chromium'),
  );
  const edge = path.join('/pf', 'Microsoft/Edge/Application/msedge.exe');
  assert.strictEqual(
    findChromium({
      env: { ProgramFiles: '/pf', PATH: '' },
      platform: 'win32',
      exists: (candidate) => candidate === edge,
    }),
    edge,
  );
  assert.strictEqual(findChromium({ env: { PATH: '/bin' }, platform: 'linux', exists: () => false }), null);
});

test('buildArgs: fixed flags, file URL of our own HTML, no user input in flags', () => {
  const args = buildArgs({ htmlFile: path.resolve('a b', 'book.html'), pdfFile: '/x/book.pdf', profileDir: '/tmp/p' });
  assert.ok(args.includes('--headless') && args.includes('--no-pdf-header-footer') && args.includes('--no-sandbox'));
  assert.ok(args.includes('--print-to-pdf=/x/book.pdf') && args.includes('--user-data-dir=/tmp/p'));
  assert.match(args.at(-1)!, /^file:\/\/.*a%20b\/book\.html$/);
});

test('renderPdf: clear errors without Chromium, on failure, on timeout and when no file appears', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-pdf-'));
  const pdfFile = path.join(dir, 'b.pdf');
  const run = (chromium: string | null, execFile?: FakeExecFile) =>
    renderPdf({ htmlFile: path.join(dir, 'b.html'), pdfFile, t, chromium, execFile: execFile as ExecFile | undefined });
  try {
    await assert.rejects(run(null), /No Chromium found/);
    await assert.rejects(
      run('x', (command, args, options, callback) => callback(new Error('exit 1\nstack'))),
      /Could not create the PDF: exit 1$/,
    );
    await assert.rejects(
      run('x', (command, args, options, callback) => callback(Object.assign(new Error('x'), { killed: true }))),
      /timed out/,
    );
    await assert.rejects(
      run('x', (command, args, options, callback) => callback(null)),
      /did not write a file/,
    );
    let seen: { command: string; options: { timeout?: number } } | undefined;
    await run('x', (command, args, options, callback) => {
      seen = { command, options };
      fs.writeFileSync(pdfFile, '%PDF');
      callback(null);
    });
    assert.strictEqual(seen?.command, 'x');
    assert.strictEqual(seen?.options.timeout, 60000);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('renderPdf: removes stale and partial files so they never pass for a result', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-pdf-'));
  const pdfFile = path.join(dir, 'b.pdf');
  const run = (execFile: FakeExecFile) =>
    renderPdf({ htmlFile: path.join(dir, 'b.html'), pdfFile, t, chromium: 'x', execFile: execFile as ExecFile });
  try {
    fs.writeFileSync(pdfFile, 'stale');
    await assert.rejects(
      run((command, args, options, callback) => callback(null)),
      /did not write a file/,
    );
    assert.ok(!fs.existsSync(pdfFile));
    await assert.rejects(
      run((command, args, options, callback) => {
        fs.writeFileSync(pdfFile, '%PDF partial');
        callback(Object.assign(new Error('x'), { killed: true }));
      }),
      /timed out/,
    );
    assert.ok(!fs.existsSync(pdfFile));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI --pdf without Chromium fails with a message, not a stack trace', () => {
  const run = generate(dimensions(), ['--pdf'], { CHROMIUM_PATH: path.join(os.tmpdir(), 'no-such-browser'), PATH: '' });
  assert.strictEqual(run.status, 1);
  assert.match(run.stderr, /^Error: No Chromium found/);
  assert.doesNotMatch(run.stderr, /\n\s+at /);
  run.cleanUp();
});

test(
  'integration: real PDF has sheets + 3 text pages, A3 landscape (skipped without Chromium)',
  { skip: !findChromium() },
  () => {
    const run = generate(dimensions(), ['--pdf']);
    try {
      assert.strictEqual(run.status, 0, run.stderr);
      const pdf = fs.readFileSync(path.join(run.outDir, 'drawing-book.pdf')).toString('latin1');
      const pages = pdf.match(/\/Type\s*\/Page[^s]/g) || [];
      const svgs = fs.readdirSync(run.outDir).filter((file) => file.endsWith('.svg')).length;
      assert.strictEqual(pages.length, svgs + 3);
      for (const box of pdf.match(/\/MediaBox\s*\[[^\]]*\]/g)!) {
        const [width, height] = box
          .match(/[\d.]+/g)!
          .map(Number)
          .slice(-2);
        assert.ok(Math.abs(width - 1190.55) < 3 && Math.abs(height - 841.89) < 3, box);
      }
    } finally {
      run.cleanUp();
    }
  },
);
