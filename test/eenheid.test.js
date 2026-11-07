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

test('pair: beide vormen binnen het vak en samen niet groter dan het vak', () => {
  const { pair } = require('../src/nesting');
  const driehoek = [
    [0, 0],
    [100, 0],
    [0, 60],
  ];
  const r = pair(driehoek, 1, 2, 3);
  assert.strictEqual(r.shapes.length, 2);
  r.shapes.forEach((vorm) =>
    vorm.forEach(([x, y]) => assert.ok(x >= -1e-9 && y >= -1e-9 && x <= r.w + 1e-9 && y <= r.h + 1e-9)),
  );
  assert.ok(r.w * r.h >= 2 * area(driehoek));
});

test('plaatindeling: alleen onderdelen met vrije nerf zijn gedraaid', () => {
  const { cfg, model } = bouw();
  const { addPage } = maakRegister();
  const { allSheets } = maakPlaatindeling({ cfg, model, addPage });
  allSheets.forEach((sh) =>
    sh.s.placed
      .filter((q) => q.rot)
      .forEach((q) => assert.strictEqual(model.parts.find((p) => p.n === q.n).nerf, 'vrij', `onderdeel ${q.n}`)),
  );
});

test('plaatindeling: standaardmaten gebruiken niet meer dan 3 + 2 platen', () => {
  const { cfg, model } = bouw();
  const { addPage } = maakRegister();
  const { sheets18, sheets9 } = maakPlaatindeling({ cfg, model, addPage });
  assert.ok(sheets18.length <= 3, 'platen 18 mm: ' + sheets18.length);
  assert.ok(sheets9.length <= 2, 'platen 9 mm: ' + sheets9.length);
});

test('zaagsneden: elke snede blijft op de plaat en kruist geen stuk', () => {
  const { cfg, model } = bouw();
  const { addPage } = maakRegister();
  const { allSheets } = maakPlaatindeling({ cfg, model, addPage });
  const { zaagsneden } = require('../src/nesting');
  const kerf = cfg.ZAAGBREEDTE;
  allSheets.forEach((sh, si) => {
    const sneden = zaagsneden(sh.s);
    assert.ok(sneden.length > 0, `plaat ${si + 1}: geen sneden`);
    sneden.forEach((c, i) => {
      assert.ok(c.van < c.tot, `plaat ${si + 1} snede ${i + 1}: lege snede`);
      const grens = c.dir === 'x' ? cfg.PLAAT_LENGTE : cfg.PLAAT_BREEDTE;
      const grens2 = c.dir === 'x' ? cfg.PLAAT_BREEDTE : cfg.PLAAT_LENGTE;
      assert.ok(c.pos >= 0 && c.pos + kerf <= grens + kerf, `plaat ${si + 1}: snede buiten plaat`);
      assert.ok(c.van >= 0 && c.tot <= grens2, `plaat ${si + 1}: snede langer dan plaat`);
      sh.s.placed.forEach((q) => {
        // blad beslaat [pos, pos+kerf] loodrecht op de snede, [van, tot] langs de snede
        const [q0, q1, r0, r1] =
          c.dir === 'x' ? [q.x, q.x + q.pw, q.y, q.y + q.ph] : [q.y, q.y + q.ph, q.x, q.x + q.pw];
        const kruist = q0 < c.pos + kerf && c.pos < q1 && r0 < c.tot && c.van < r1;
        assert.ok(!kruist, `plaat ${si + 1}: snede ${i + 1} snijdt onderdeel ${q.n}`);
      });
    });
    for (let i = 1; i < sneden.length; i++) assert.ok(sneden[i].depth >= sneden[i - 1].depth, 'volgorde');
  });
});
