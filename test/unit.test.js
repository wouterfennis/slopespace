'use strict';
// Unit tests for individual functions. Modules write nothing when loaded, so this works without a process or files.
const test = require('node:test');
const assert = require('node:assert');
const { makeCfg } = require('../src/config');
const { buildModel } = require('../src/model');
const { makeRegister } = require('../src/page');
const makeSheetLayout = require('../src/sheet-layout');
const { area } = require('../src/util');
const { createTranslator } = require('../src/i18n');
const { dimensions } = require('./helpers');

const t = createTranslator('nl');

const build = (...changes) => {
  const cfg = makeCfg(dimensions(...changes));
  const model = buildModel(cfg, t);
  return { cfg, model };
};

test('fmt: one decimal, comma for Dutch and point for English', () => {
  const nl = createTranslator('nl').fmt,
    en = createTranslator('en').fmt;
  assert.strictEqual(nl(12), '12');
  assert.strictEqual(nl(12.34), '12,3');
  assert.strictEqual(nl(0.05), '0,1');
  assert.strictEqual(en(12.34), '12.3');
});

test('area: rectangle and triangle', () => {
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

test('crow: always at least 2 positions within the part, without NaN', () => {
  const { model } = build();
  for (let h = 20; h <= 400; h++) {
    const r = model.crow(h);
    assert.ok(r.length >= 2, `h=${h}`);
    r.forEach((v) => assert.ok(Number.isFinite(v) && v >= 0 && v <= h, `h=${h} v=${v}`));
  }
});

test('rowsAt: holes lie within the depth of the side wall', () => {
  const { model } = build();
  for (const zm of [9, 300, model.cabinet.H - 9]) {
    const d = model.yi(zm);
    model.rowsAt(zm).forEach((v) => assert.ok(v > 0 && v < d, `zm=${zm} v=${v}`));
  }
});

test('parts: unique keys, consecutive numbers, part() and nr()', () => {
  const { model } = build();
  const ids = model.parts.map((p) => p.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  model.parts.forEach((p, i) => {
    assert.strictEqual(p.n, i + 1);
    assert.strictEqual(model.nr(p.id), i + 1);
    assert.strictEqual(model.part(p.id), p);
  });
  assert.throws(() => model.part('does-not-exist'), /Unknown part/);
});

test('sheet layout: everything placed, within the sheet, without overlap', () => {
  const { cfg, model } = build();
  const { addPage } = makeRegister();
  const { allSheets, sheets18, sheets9 } = makeSheetLayout({ cfg, model, addPage, t });
  assert.strictEqual(allSheets.length, sheets18.length + sheets9.length);

  const expected = model.parts.reduce((a, p) => a + p.qty, 0);
  const placedCount = allSheets.reduce((a, sh) => a + sh.s.placed.reduce((b, q) => b + (q.shapes ? 2 : 1), 0), 0);
  assert.strictEqual(placedCount, expected);

  allSheets.forEach((sh, si) => {
    const boxes = sh.s.placed;
    boxes.forEach((q) => {
      assert.ok(q.x >= 0 && q.y >= 0, `plaat ${si + 1}: negatieve positie`);
      assert.ok(q.x + q.pw <= cfg.SHEET_LENGTH && q.y + q.ph <= cfg.SHEET_WIDTH, `plaat ${si + 1}: buiten plaat`);
    });
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i],
          b = boxes[j];
        const overlap = a.x < b.x + b.pw && b.x < a.x + a.pw && a.y < b.y + b.ph && b.y < a.y + a.ph;
        assert.ok(!overlap, `plaat ${si + 1}: ${a.n} en ${b.n} overlappen`);
      }
  });
});

test('sheet layout: parts with noRot are not rotated', () => {
  const { cfg, model } = build();
  const { addPage } = makeRegister();
  const { allSheets } = makeSheetLayout({ cfg, model, addPage, t });
  allSheets.forEach((sh) => sh.s.placed.filter((q) => q.noRot).forEach((q) => assert.ok(!q.rot, `part ${q.n}`)));
});

test('modules write nothing when loaded: the model can be recomputed with other dimensions', () => {
  const a = build();
  const b = build(['slides.lengthUpper', 300]);
  assert.notStrictEqual(a.model.cabinet.up.D, b.model.cabinet.up.D);
  assert.strictEqual(b.model.cabinet.up.D, 300);
});

test('pair: both shapes within the box and together not larger than the box', () => {
  const { pair } = require('../src/nesting');
  const triangle = [
    [0, 0],
    [100, 0],
    [0, 60],
  ];
  const r = pair(triangle, 1, 2, 3);
  assert.strictEqual(r.shapes.length, 2);
  r.shapes.forEach((shape) =>
    shape.forEach(([x, y]) => assert.ok(x >= -1e-9 && y >= -1e-9 && x <= r.w + 1e-9 && y <= r.h + 1e-9)),
  );
  assert.ok(r.w * r.h >= 2 * area(triangle));
});

test('sheet layout: only parts with free grain are rotated', () => {
  const { cfg, model } = build();
  const { addPage } = makeRegister();
  const { allSheets } = makeSheetLayout({ cfg, model, addPage, t });
  allSheets.forEach((sh) =>
    sh.s.placed
      .filter((q) => q.rot)
      .forEach((q) => assert.strictEqual(model.parts.find((p) => p.n === q.n).grain, 'free', `part ${q.n}`)),
  );
});

test('sheet layout: default dimensions use no more than 3 + 2 sheets', () => {
  const { cfg, model } = build();
  const { addPage } = makeRegister();
  const { sheets18, sheets9 } = makeSheetLayout({ cfg, model, addPage, t });
  assert.ok(sheets18.length <= 3, 'sheets 18 mm: ' + sheets18.length);
  assert.ok(sheets9.length <= 2, 'sheets 9 mm: ' + sheets9.length);
});

test('sawCuts: every cut stays on the sheet and crosses no piece', () => {
  const { cfg, model } = build();
  const { addPage } = makeRegister();
  const { allSheets } = makeSheetLayout({ cfg, model, addPage, t });
  const { sawCuts } = require('../src/nesting');
  const kerf = cfg.KERF;
  allSheets.forEach((sh, si) => {
    const sawCutList = sawCuts(sh.s);
    assert.ok(sawCutList.length > 0, `plaat ${si + 1}: geen sneden`);
    sawCutList.forEach((c, i) => {
      assert.ok(c.from < c.to, `plaat ${si + 1} snede ${i + 1}: lege snede`);
      const cutoff = c.dir === 'x' ? cfg.SHEET_LENGTH : cfg.SHEET_WIDTH;
      const cutoff2 = c.dir === 'x' ? cfg.SHEET_WIDTH : cfg.SHEET_LENGTH;
      assert.ok(c.pos >= 0 && c.pos + kerf <= cutoff + kerf, `plaat ${si + 1}: snede buiten plaat`);
      assert.ok(c.from >= 0 && c.to <= cutoff2, `plaat ${si + 1}: snede langer dan plaat`);
      sh.s.placed.forEach((q) => {
        // the blade covers [pos, pos+kerf] perpendicular to the cut, [from, to] along the cut
        const [q0, q1, r0, r1] =
          c.dir === 'x' ? [q.x, q.x + q.pw, q.y, q.y + q.ph] : [q.y, q.y + q.ph, q.x, q.x + q.pw];
        const crosses = q0 < c.pos + kerf && c.pos < q1 && r0 < c.to && c.from < r1;
        assert.ok(!crosses, `sheet ${si + 1}: cut ${i + 1} cuts part ${q.n}`);
      });
    });
    for (let i = 1; i < sawCutList.length; i++) assert.ok(sawCutList[i].depth >= sawCutList[i - 1].depth, 'order');
  });
});
