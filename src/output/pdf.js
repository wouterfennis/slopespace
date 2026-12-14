'use strict';
// PDF of the drawing book: headless Chromium prints our own generated HTML (A3 landscape comes from its @page rule).
// Only local files are passed to the browser, never user-supplied URLs.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile: nodeExecFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const TIMEOUT_MS = 60 * 1000;
const COMMAND_NAMES = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'chrome'];
const WINDOWS_PATHS = [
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
function findChromium({ env = process.env, platform = process.platform, exists = fs.existsSync } = {}) {
  if (env.CHROMIUM_PATH) {
    return exists(env.CHROMIUM_PATH) ? env.CHROMIUM_PATH : null;
  }
  const extension = platform === 'win32' ? '.exe' : '';
  const searchPath = (env.PATH || env.Path || '').split(path.delimiter).filter(Boolean);
  const candidates = [];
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
function buildArgs({ htmlFile, pdfFile, profileDir }) {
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
function killGroup(child) {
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
async function renderPdf({ htmlFile, pdfFile, t, chromium = findChromium(), execFile = nodeExecFile }) {
  if (!chromium) {
    throw new Error(t('pdf.error.noChromium'));
  }
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-chromium-'));
  const args = buildArgs({ htmlFile, pdfFile: path.resolve(pdfFile), profileDir });
  // A file from an earlier run (or a partial one from a failed run) must never pass for the result of this run.
  fs.rmSync(pdfFile, { force: true });
  try {
    await new Promise((resolve, reject) => {
      // Own process group (not on Windows) so a timeout can stop Chromium's helper processes too.
      // Declared before the call: the callback reads child and may run before execFile returns (as in the tests).
      let child;
      // eslint-disable-next-line prefer-const
      child = execFile(
        chromium,
        args,
        { timeout: TIMEOUT_MS, windowsHide: true, detached: process.platform !== 'win32' },
        (error) => {
          if (error?.killed) {
            killGroup(child);
          }
          error ? reject(error) : resolve();
        },
      );
    });
  } catch (error) {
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

module.exports = { renderPdf, findChromium, buildArgs, TIMEOUT_MS };
