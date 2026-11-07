'use strict';
// Hulpfuncties voor de tests: de generator als los proces draaien, met eigen maten en een tijdelijke uitvoermap.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const STANDAARD = JSON.parse(fs.readFileSync(path.join(ROOT, 'maten.json'), 'utf8'));

// Kopie van de standaardmaten met aanpassingen: maten(['geleiders.lengteBoven', 320])
function maten(...wijzigingen) {
  const c = JSON.parse(JSON.stringify(STANDAARD));
  for (const [pad, waarde] of wijzigingen) {
    const sleutels = pad.split('.');
    const laatste = sleutels.pop();
    sleutels.reduce((o, k) => o[k], c)[laatste] = waarde;
  }
  return c;
}

// Draait de generator; geeft { status, stdout, stderr, map, opruimen } terug. map is de tijdelijke uitvoermap.
function genereer(config) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ladeblok-'));
  const cfg = path.join(tmp, 'maten.json');
  const map = path.join(tmp, 'uitvoer');
  fs.writeFileSync(cfg, JSON.stringify(config));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'genereer.js'), cfg, map], { encoding: 'utf8' });
  return {
    status: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    map,
    opruimen: () => fs.rmSync(tmp, { recursive: true, force: true }),
  };
}

const bestanden = (map, ext) => fs.readdirSync(map).filter((f) => f.endsWith(ext));

module.exports = { ROOT, maten, genereer, bestanden };
