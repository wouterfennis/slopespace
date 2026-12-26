// PDF output: finding the browser, command line arguments, errors, and (when a browser exists) a real PDF.
import test from 'node:test';
import assert from 'node:assert';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderPdf, findChromium, buildArgs, TIMEOUT_MS } from '../src/output/pdf.ts';
import { createTranslator } from '../src/i18n/index.ts';
import { dimensions, generate } from './helpers.ts';

// The tests replace spawn with a fake child process: run(child) decides when and how it exits.
type Spawn = NonNullable<Parameters<typeof renderPdf>[0]['spawn']>;
type FakeChild = EventEmitter & { pid: number; kill: (signal?: string) => boolean; killedWith?: string };
interface SpawnCall {
  command: string;
  args: string[];
  options: { detached?: boolean; windowsHide?: boolean };
}

function fakeSpawn(run: (child: FakeChild) => void, calls: SpawnCall[] = []): Spawn {
  return ((command: string, args: string[], options: SpawnCall['options']) => {
    calls.push({ command, args, options });
    const child = Object.assign(new EventEmitter(), {
      pid: 4242,
      kill(this: FakeChild, signal?: string) {
        this.killedWith = signal;
        queueMicrotask(() => this.emit('exit', null, signal));
        return true;
      },
    }) as FakeChild;
    // After renderPdf has attached its listeners, as with a real process.
    queueMicrotask(() => run(child));
    return child;
  }) as unknown as Spawn;
}
const exits =
  (code: number | null, signal: string | null = null) =>
  (child: FakeChild) =>
    child.emit('exit', code, signal);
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

test('renderPdf: clear errors without Chromium, on failure, on a spawn error and when no file appears', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-pdf-'));
  const pdfFile = path.join(dir, 'b.pdf');
  const run = (chromium: string | null, spawn?: Spawn) =>
    renderPdf({ htmlFile: path.join(dir, 'b.html'), pdfFile, t, chromium, spawn });
  try {
    await assert.rejects(run(null), /No Chromium found/);
    await assert.rejects(run('x', fakeSpawn(exits(1))), /Could not create the PDF: .*exit code 1$/);
    await assert.rejects(run('x', fakeSpawn(exits(null, 'SIGSEGV'))), /exit code SIGSEGV$/);
    await assert.rejects(
      run(
        'x',
        fakeSpawn((child) => child.emit('error', new Error('spawn x ENOENT\nmore'))),
      ),
      /Could not create the PDF: spawn x ENOENT$/,
    );
    await assert.rejects(run('x', fakeSpawn(exits(0))), /did not write a file/);
    const calls: SpawnCall[] = [];
    await renderPdf({
      htmlFile: path.join(dir, 'b.html'),
      pdfFile,
      t,
      chromium: 'x',
      platform: 'linux',
      spawn: fakeSpawn((child) => {
        fs.writeFileSync(pdfFile, '%PDF');
        exits(0)(child);
      }, calls),
    });
    assert.strictEqual(calls[0]?.command, 'x');
    // Its own process group, so a timeout can stop the helper processes (issue #7).
    assert.strictEqual(calls[0]?.options.detached, true);
    assert.strictEqual(calls[0]?.options.windowsHide, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('renderPdf: a timeout kills the whole process group, removes a partial file and says it timed out', async (context) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-pdf-'));
  const pdfFile = path.join(dir, 'b.pdf');
  context.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    for (const platform of ['linux', 'win32'] as const) {
      let child: FakeChild | undefined;
      const calls: SpawnCall[] = [];
      const killed: [pid: number, signal: unknown][] = [];
      const kill = context.mock.method(process, 'kill', (pid: number, signal: unknown) => {
        killed.push([pid, signal]);
        // The group is gone, and with it the main process.
        queueMicrotask(() => child!.emit('exit', null, 'SIGKILL'));
        return true;
      });
      const result = renderPdf({
        htmlFile: path.join(dir, 'b.html'),
        pdfFile,
        t,
        chromium: 'x',
        platform,
        // Writes part of a file and then hangs.
        spawn: fakeSpawn((started) => {
          child = started;
          fs.writeFileSync(pdfFile, '%PDF partial');
        }, calls),
      });
      await new Promise((resolve) => setImmediate(resolve));
      context.mock.timers.tick(TIMEOUT_MS - 1);
      assert.strictEqual(child!.killedWith, undefined);
      assert.deepStrictEqual(killed, []);
      context.mock.timers.tick(1);
      await assert.rejects(result, /Could not create the PDF: timed out$/);
      assert.ok(!fs.existsSync(pdfFile));
      if (platform === 'linux') {
        assert.strictEqual(calls[0]!.options.detached, true);
        assert.deepStrictEqual(killed, [[-4242, 'SIGKILL']]);
        assert.strictEqual(child!.killedWith, undefined);
      } else {
        // No process groups on Windows: only the main process.
        assert.strictEqual(calls[0]!.options.detached, false);
        assert.deepStrictEqual(killed, []);
        assert.strictEqual(child!.killedWith, 'SIGKILL');
      }
      kill.mock.restore();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('renderPdf: removes stale and partial files so they never pass for a result', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-pdf-'));
  const pdfFile = path.join(dir, 'b.pdf');
  const run = (spawn: Spawn) => renderPdf({ htmlFile: path.join(dir, 'b.html'), pdfFile, t, chromium: 'x', spawn });
  try {
    fs.writeFileSync(pdfFile, 'stale');
    await assert.rejects(run(fakeSpawn(exits(0))), /did not write a file/);
    assert.ok(!fs.existsSync(pdfFile));
    await assert.rejects(
      run(
        fakeSpawn((child) => {
          fs.writeFileSync(pdfFile, '%PDF partial');
          exits(1)(child);
        }),
      ),
      /exit code 1$/,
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
