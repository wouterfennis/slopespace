// PDF of the drawing book: headless Chromium prints our own generated HTML (A3 landscape comes from its @page rule).
// Only local files are passed to the browser, never user-supplied URLs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn as nodeSpawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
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
  spawn?: typeof nodeSpawn;
  /** Decides whether Chromium gets its own process group (not on Windows). */
  platform?: NodeJS.Platform;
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

// Stops Chromium with all its helper processes (renderer, GPU, zygote): they share the process group that detached
// gave the main process. Windows has no process groups; there only the main process is stopped.
function killChromium(child: ChildProcess, platform: NodeJS.Platform) {
  try {
    if (platform !== 'win32' && child.pid) {
      process.kill(-child.pid, 'SIGKILL');
    } else {
      child.kill('SIGKILL');
    }
  } catch {
    // Already gone.
  }
}

// Writes pdfFile from htmlFile. Rejects with an Error whose message is meant for the user.
// spawn, platform and chromium can be replaced (tests).
async function renderPdf({
  htmlFile,
  pdfFile,
  t,
  chromium = findChromium(),
  spawn = nodeSpawn,
  platform = process.platform,
}: RenderOptions): Promise<void> {
  if (!chromium) {
    throw new Error(t('pdf.error.noChromium'));
  }
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-chromium-'));
  const args = buildArgs({ htmlFile, pdfFile: path.resolve(pdfFile), profileDir });
  // A file from an earlier run (or a partial one from a failed run) must never pass for the result of this run.
  fs.rmSync(pdfFile, { force: true });
  try {
    await new Promise<void>((resolve, reject) => {
      // spawn, not execFile: execFile does not pass detached on to spawn (issue #7). detached gives Chromium its own
      // process group (not on Windows), so the timeout can stop its helper processes too. Its output is not read.
      const child = spawn(chromium, args, { detached: platform !== 'win32', windowsHide: true, stdio: 'ignore' });
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        killChromium(child, platform);
      }, TIMEOUT_MS);
      child.once('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
      child.once('exit', (code, signal) => {
        clearTimeout(timer);
        if (timedOut) {
          reject(new Error(t('pdf.error.timeout')));
        } else if (code === 0) {
          resolve();
        } else {
          reject(new Error(t('pdf.error.exit', { code: code ?? signal ?? '' })));
        }
      });
    });
  } catch (error_) {
    fs.rmSync(pdfFile, { force: true });
    throw new Error(t('pdf.error.failed', { message: (error_ as Error).message.split('\n')[0] }));
  } finally {
    fs.rmSync(profileDir, { recursive: true, force: true });
  }
  if (!fs.existsSync(pdfFile)) {
    throw new Error(t('pdf.error.failed', { message: t('pdf.error.noFile') }));
  }
}

export { renderPdf, findChromium, buildArgs, TIMEOUT_MS };
