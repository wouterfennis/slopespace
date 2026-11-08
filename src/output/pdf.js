'use strict';
// PDF of the drawing book: headless Chromium prints our own generated HTML (A3 landscape comes from its @page rule).
// Only local files are passed to the browser, never user-supplied URLs.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile: nodeExecFile } = require('child_process');
const { pathToFileURL } = require('url');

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
  if (env.CHROMIUM_PATH) return exists(env.CHROMIUM_PATH) ? env.CHROMIUM_PATH : null;
  const exe = platform === 'win32' ? '.exe' : '';
  const dirs = (env.PATH || env.Path || '').split(path.delimiter).filter(Boolean);
  const candidates = [];
  for (const dir of dirs) for (const name of COMMAND_NAMES) candidates.push(path.join(dir, name + exe));
  if (platform === 'win32')
    for (const [variable, rest] of WINDOWS_PATHS) if (env[variable]) candidates.push(path.join(env[variable], rest));
  if (platform === 'darwin') candidates.push(...MAC_PATHS);
  return candidates.find((p) => exists(p)) || null;
}

// Fixed command line arguments; the profile directory keeps a running browser from taking over the job.
function buildArgs({ htmlFile, pdfFile, profileDir }) {
  return [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    `--user-data-dir=${profileDir}`,
    `--print-to-pdf=${pdfFile}`,
    '--no-pdf-header-footer',
    pathToFileURL(path.resolve(htmlFile)).href,
  ];
}

// Writes pdfFile from htmlFile. Rejects with an Error whose message is meant for the user.
// execFile and chromium can be replaced (tests).
async function renderPdf({ htmlFile, pdfFile, t, chromium = findChromium(), execFile = nodeExecFile }) {
  if (!chromium) throw new Error(t('pdf.error.noChromium'));
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ladeblok-chromium-'));
  const args = buildArgs({ htmlFile, pdfFile: path.resolve(pdfFile), profileDir });
  try {
    await new Promise((resolve, reject) => {
      execFile(chromium, args, { timeout: TIMEOUT_MS, windowsHide: true }, (err) => (err ? reject(err) : resolve()));
    });
  } catch (e) {
    throw new Error(t('pdf.error.failed', { message: e.killed ? t('pdf.error.timeout') : e.message.split('\n')[0] }));
  } finally {
    fs.rmSync(profileDir, { recursive: true, force: true });
  }
  if (!fs.existsSync(pdfFile)) throw new Error(t('pdf.error.failed', { message: t('pdf.error.noFile') }));
}

module.exports = { renderPdf, findChromium, buildArgs, TIMEOUT_MS };
