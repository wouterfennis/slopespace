'use strict';
// Eenheidstests voor losse functies. Modules schrijven niets bij het inladen, dus dit kan zonder proces of bestanden.
const test = require('node:test');
const assert = require('node:assert');
const { maakCfg } = require('../src/config');
const { maakModel } = require('../src/model');
const { maakRegister } = require('../src/pagina');
const maakPlaatindeling = require('../src/plaatindeling');
const { fmt, area } = require('../src/util');
const { maten } = require('./hulp');

const bouw = (...wijzigingen) => {
  const cfg = maakCfg(maten(...wijzigingen));
  const model = maakModel(cfg);
  return { cfg, model };
};

test('fmt: één decimaal met komma', () => {
  assert.strictEqual(fmt(12), '12');
  assert.strictEqual(fmt(12.34), '12,3');
  assert.strictEqual(fmt(0.05), '0,1');
});

test('area: rechthoek en driehoek', () => {
  assert.strictEqual(
    area([
      [0, 0],
      [4, 0],
      [4, 3],
      [0, 3],
    ]),
    12,
  );
  assert.strictEqual(
    area([
      [0, 0],
      [4, 0],
      [0, 3],
    ]),
    6,
  );
});

test('crow: altijd minstens 2 posities binnen het onderdeel, zonder NaN', () => {
  const { model } = bouw();
  for (let h = 20; h <= 400; h++) {
    const r = model.crow(h);
    assert.ok(r.length >= 2, `h=${h}`);
    r.forEach((v) => assert.ok(Number.isFinite(v) && v >= 0 && v <= h, `h=${h} v=${v}`));
  }
});

test('rowsAt: gaten liggen binnen de diepte van de zijwand', () => {
  const { model } = bouw();
  for (const zm of [9, 300, model.kast.H - 9]) {
    const d = model.yi(zm);
    model.rowsAt(zm).forEach((v) => assert.ok(v > 0 && v < d, `zm=${zm} v=${v}`));
  }
});

test('onderdelen: unieke sleutels, doorlopende nummers, onderdeel() en nr()', () => {
  const { model } = bouw();
  const ids = model.parts.map((p) => p.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  model.parts.forEach((p, i) => {
    assert.strictEqual(p.n, i + 1);
    assert.strictEqual(model.nr(p.id), i + 1);
    assert.strictEqual(model.onderdeel(p.id), p);
  });
  assert.throws(() => model.onderdeel('bestaat-niet'), /onbekend onderdeel/);
});

test('plaatindeling: alles geplaatst, binnen de plaat, zonder overlap', () => {
  const { cfg, model } = bouw();
  const { addPage } = maakRegister();
  const { allSheets, sheets18, sheets9 } = maakPlaatindeling({ cfg, model, addPage });
  assert.strictEqual(allSheets.length, sheets18.length + sheets9.length);

  const verwacht = model.parts.reduce((a, p) => a + p.qty, 0);
  const geplaatst = allSheets.reduce((a, sh) => a + sh.s.placed.reduce((b, q) => b + (q.shapes ? 2 : 1), 0), 0);
  assert.strictEqual(geplaatst, verwacht);

  allSheets.forEach((sh, si) => {
    const dozen = sh.s.placed;
    dozen.forEach((q) => {
      assert.ok(q.x >= 0 && q.y >= 0, `plaat ${si + 1}: negatieve positie`);
      assert.ok(q.x + q.pw <= cfg.PLAAT_LENGTE && q.y + q.ph <= cfg.PLAAT_BREEDTE, `plaat ${si + 1}: buiten plaat`);
    });
    for (let i = 0; i < dozen.length; i++)
      for (let j = i + 1; j < dozen.length; j++) {
        const a = dozen[i],
          b = dozen[j];
        const overlap = a.x < b.x + b.pw && b.x < a.x + a.pw && a.y < b.y + b.ph && b.y < a.y + a.ph;
        assert.ok(!overlap, `plaat ${si + 1}: ${a.n} en ${b.n} overlappen`);
      }
  });
});

test('plaatindeling: onderdelen met noRot worden niet gedraaid', () => {
  const { cfg, model } = bouw();
  const { addPage } = maakRegister();
  const { allSheets } = maakPlaatindeling({ cfg, model, addPage });
  allSheets.forEach((sh) => sh.s.placed.filter((q) => q.noRot).forEach((q) => assert.ok(!q.rot, `onderdeel ${q.n}`)));
});

test('modules schrijven niets bij het inladen: model is te herberekenen met andere maten', () => {
  const a = bouw();
  const b = bouw(['geleiders.lengteBoven', 300]);
  assert.notStrictEqual(a.model.kast.up.D, b.model.kast.up.D);
  assert.strictEqual(b.model.kast.up.D, 300);
});
