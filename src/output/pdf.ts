// PDF of the drawing book: headless Chromium prints our own generated HTML (A3 landscape comes from its @page rule).
// Only local files are passed to the browser, never user-supplied URLs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile as nodeExecFile } from 'node:child_process';
import type { ChildProcess, ExecFileException, ExecFileOptions } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import type { Translator } from '../types.ts';

interface FindOptions {
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
  exists?: (file: string) => boolean;
}
interface RenderOptions {
  htmlFile: string;
  pdfFile: string;
  t: Translator;
  /** Path of the browser; null or false: none (the website passes false when PDFs are off). */
  chromium?: string | null | false;
  execFile?: typeof nodeExecFile;
}

const TIMEOUT_MS = 60 * 1000;
const COMMAND_NAMES = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'chrome'];
const WINDOWS_PATHS: [variable: string, rest: string][] = [
  ['ProgramFiles', 'Google/Chrome/Application/chrome.exe'],
  ['ProgramFiles(x86)', 'Google/Chrome/Application/chrome.exe'],
  ['ProgramFiles', 'Microsoft/Edge/Application/msedge.exe'],
  ['ProgramFiles(x86)', 'Microsoft/Edge/Application/msedge.exe'],
];
const MAC_PATHS = [
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

// Path of a Chromium-based browser, or null. CHROMIUM_PATH wins; otherwise PATH and well-known locations.
function findChromium({ env = process.env, platform = process.platform, exists = fs.existsSync }: FindOptions = {}):
  string | null {
  if (env.CHROMIUM_PATH) {
    return exists(env.CHROMIUM_PATH) ? env.CHROMIUM_PATH : null;
  }
  const extension = platform === 'win32' ? '.exe' : '';
  const searchPath = (env.PATH || env.Path || '').split(path.delimiter).filter(Boolean);
  const candidates: string[] = [];
  for (const directory of searchPath) {
    for (const name of COMMAND_NAMES) {
      candidates.push(path.join(directory, name + extension));
    }
  }
  if (platform === 'win32') {
    for (const [variable, rest] of WINDOWS_PATHS) {
      if (env[variable]) {
        candidates.push(path.join(env[variable], rest));
      }
    }
  }
  if (platform === 'darwin') {
    candidates.push(...MAC_PATHS);
  }
  return candidates.find((candidate) => exists(candidate)) || null;
}

// Fixed command line arguments; the profile directory keeps a running browser from taking over the job.
function buildArgs({
  htmlFile,
  pdfFile,
  profileDir,
}: {
  htmlFile: string;
  pdfFile: string;
  profileDir: string;
}): string[] {
  return [
    '--headless',
    // The container has no user namespaces for the sandbox. Safe here: only our own generated local HTML is opened.
    '--no-sandbox',
    '--disable-gpu',
    `--user-data-dir=${profileDir}`,
    `--print-to-pdf=${pdfFile}`,
    '--no-pdf-header-footer',
    pathToFileURL(path.resolve(htmlFile)).href,
  ];
}

// Stops the helper processes Chromium left behind after the main process was killed.
function killGroup(child: ChildProcess | undefined) {
  if (!child?.pid || process.platform === 'win32') {
    return;
  }
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    // Already gone.
  }
}

// Writes pdfFile from htmlFile. Rejects with an Error whose message is meant for the user.
// execFile and chromium can be replaced (tests).
async function renderPdf({
  htmlFile,
  pdfFile,
  t,
  chromium = findChromium(),
  execFile = nodeExecFile,
}: RenderOptions): Promise<void> {
  if (!chromium) {
    throw new Error(t('pdf.error.noChromium'));
  }
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-chromium-'));
  const args = buildArgs({ htmlFile, pdfFile: path.resolve(pdfFile), profileDir });
  // A file from an earlier run (or a partial one from a failed run) must never pass for the result of this run.
  fs.rmSync(pdfFile, { force: true });
  // Meant to give Chromium its own process group (not on Windows), so a timeout can stop its helper processes too.
  // Known bug (plan 09): execFile does not pass detached on to spawn, so this has no effect and killGroup finds no
  // group. @types/node rightly leaves detached out of ExecFileOptions; the wider type keeps today's behaviour.
  const options: ExecFileOptions & { detached: boolean } = {
    timeout: TIMEOUT_MS,
    windowsHide: true,
    detached: process.platform !== 'win32',
  };
  try {
    // The promise settles with the error (or null) and the catch below handles it, together with an error that
    // execFile throws straight away.
    const failure = await new Promise<ExecFileException | null>((resolve) => {
      // Declared before the call: the callback reads child and may run before execFile returns (as in the tests).
      let child: ChildProcess;
      // eslint-disable-next-line prefer-const
      child = execFile(chromium, args, options, (error) => {
        if (error?.killed) {
          killGroup(child);
        }
        resolve(error);
      });
    });
    if (failure) {
      throw failure;
    }
  } catch (error_) {
    // killed: execFile stopped the browser at the timeout.
    const error = error_ as Error & { killed?: boolean };
    fs.rmSync(pdfFile, { force: true });
    throw new Error(
      t('pdf.error.failed', { message: error.killed ? t('pdf.error.timeout') : error.message.split('\n')[0] }),
    );
  } finally {
    fs.rmSync(profileDir, { recursive: true, force: true });
  }
  if (!fs.existsSync(pdfFile)) {
    throw new Error(t('pdf.error.failed', { message: t('pdf.error.noFile') }));
  }
}

export { renderPdf, findChromium, buildArgs, TIMEOUT_MS };
