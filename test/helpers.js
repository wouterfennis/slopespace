'use strict';
// Helpers for the tests: run the generator as a separate process, with its own dimensions and a temporary output directory.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DEFAULTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'dimensions.json'), 'utf8'));

// Copy of the default dimensions with changes: dimensions(['slides.lengthUpper', 320])
function dimensions(...changes) {
  const c = JSON.parse(JSON.stringify(DEFAULTS));
  for (const [keyPath, value] of changes) {
    const keys = keyPath.split('.');
    const last = keys.pop();
    keys.reduce((o, k) => o[k], c)[last] = value;
  }
  return c;
}

// Runs the generator; returns { status, stdout, stderr, map, cleanUp }. map is the temporary output directory.
function generate(config, extraArgs = [], env = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-'));
  const cfg = path.join(tmp, 'dimensions.json');
  const map = path.join(tmp, 'out');
  fs.writeFileSync(cfg, JSON.stringify(config));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'generate.js'), cfg, map, ...extraArgs], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return {
    status: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    map,
    cleanUp: () => fs.rmSync(tmp, { recursive: true, force: true }),
  };
}

const files = (map, ext) => fs.readdirSync(map).filter((f) => f.endsWith(ext));

module.exports = { ROOT, dimensions, generate, files };
