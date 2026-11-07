'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { maten, genereer, bestanden } = require('./hulp');

test('standaardmaten: alle bestanden worden gemaakt en zijn schoon', () => {
  const r = genereer(maten());
  try {
    assert.strictEqual(r.status, 0, r.stderr);
    const svgs = bestanden(r.map, '.svg');
    assert.strictEqual(svgs.length, 17);
    for (const f of ['zaaglijst.csv', 'plaatindeling.csv', 'stuklijst.csv', 'tekeningenboek.html']) {
      assert.ok(fs.existsSync(path.join(r.map, f)), f + ' ontbreekt');
    }
    for (const f of fs.readdirSync(r.map)) {
      const tekst = fs.readFileSync(path.join(r.map, f), 'utf8');
      assert.ok(!/NaN|undefined|Infinity/.test(tekst), f + ' bevat NaN/undefined/Infinity');
    }
    for (const f of svgs) {
      const s = fs.readFileSync(path.join(r.map, f), 'utf8');
      assert.ok(s.startsWith('<svg') && s.endsWith('</svg>'), f + ' is geen compleet svg');
      assert.strictEqual(
        (s.match(/<text/g) || []).length,
        (s.match(/<\/text>/g) || []).length,
        f + ': <text> niet gesloten',
      );
    }
  } finally {
    r.opruimen();
  }
});

test('onbruikbare maten geven Fout: zonder stacktrace', () => {
  const r = genereer(maten(['geleiders.lengteBoven', 600]));
  try {
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /^Fout: maten\.json: /);
    assert.doesNotMatch(r.stderr, /\n\s+at /);
  } finally {
    r.opruimen();
  }
});

test('esc() maakt <, >, & en " veilig', () => {
  const { esc } = require('../src/svg');
  assert.strictEqual(esc('a<b>&"c"'), 'a&lt;b&gt;&amp;&quot;c&quot;');
});
