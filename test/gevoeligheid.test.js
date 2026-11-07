'use strict';
// Elke variatie van de maten moet slagen zonder NaN, of een nette Fout: geven. Dit had de crow()-bug gevonden.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { maten, genereer } = require('./hulp');

const reeks = (van, tot, stap) => Array.from({ length: Math.floor((tot - van) / stap) + 1 }, (_, i) => van + i * stap);
const varianten = [
  ...reeks(250, 360, 5).map((v) => ['geleiders.lengteBoven', v]),
  ...reeks(200, 340, 20).map((v) => ['indeling.hoogteOnderVak', v]),
  ...reeks(30, 300, 30).map((v) => ['plafond.vlakDiepte', v]),
  ...reeks(1500, 1700, 50).map((v) => ['inbouwruimte.breedte', v]),
];

for (const [pad, waarde] of varianten) {
  test(`${pad} = ${waarde}`, () => {
    const r = genereer(maten([pad, waarde]));
    try {
      if (r.status === 0) {
        for (const f of fs.readdirSync(r.map)) {
          const tekst = fs.readFileSync(path.join(r.map, f), 'utf8');
          assert.ok(!/NaN|undefined|Infinity/.test(tekst), f + ' bevat NaN/undefined/Infinity');
        }
      } else {
        assert.strictEqual(r.status, 1);
        assert.match(r.stderr, /^Fout: /, r.stderr.slice(0, 300));
        assert.doesNotMatch(r.stderr, /\n\s+at /, 'stacktrace in foutmelding');
      }
    } finally {
      r.opruimen();
    }
  });
}
