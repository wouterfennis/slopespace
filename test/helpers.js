'use strict';
// Helpers for the tests: run the generator as a separate process, with its own dimensions and a temporary output directory.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DEFAULTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'dimensions.json'), 'utf8'));

// Copy of the default dimensions with changes: dimensions(['slides.lengthUpper', 320])
function dimensions(...changes) {
  const config = JSON.parse(JSON.stringify(DEFAULTS));
  for (const [keyPath, value] of changes) {
    const keys = keyPath.split('.');
    const last = keys.pop();
    keys.reduce((level, key) => level[key], config)[last] = value;
  }
  return config;
}

// Runs the generator; returns { status, stdout, stderr, outDir, cleanUp }. outDir is the temporary output directory.
function generate(config, extraArgs = [], env = {}) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-'));
  const configFile = path.join(tempDir, 'dimensions.json');
  const outDir = path.join(tempDir, 'out');
  fs.writeFileSync(configFile, JSON.stringify(config));
  const result = spawnSync(process.execPath, [path.join(ROOT, 'generate.js'), configFile, outDir, ...extraArgs], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    outDir,
    cleanUp: () => fs.rmSync(tempDir, { recursive: true, force: true }),
  };
}

const files = (dir, extension) => fs.readdirSync(dir).filter((file) => file.endsWith(extension));

module.exports = { ROOT, dimensions, generate, files };
