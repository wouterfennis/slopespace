// Unit tests for individual functions. Modules write nothing when loaded, so this works without a process or files.
import test from 'node:test';
import assert from 'node:assert';
import { makeSettings } from '../src/config.ts';
import { buildModel } from '../src/model/index.ts';
import { makeRegister } from '../src/page.ts';
import makeSheetLayout from '../src/sheet-layout.ts';
import { area } from '../src/util.ts';
import { createTranslator, catalogs } from '../src/i18n/index.ts';
import { dimensions, generate } from './helpers.ts';
import type { Change } from './helpers.ts';
import type { Polygon } from '../src/types.ts';
import fs from 'node:fs';
import path from 'node:path';
import * as constants from '../src/constants.ts';
import { pair, sawCuts } from '../src/nesting.ts';
import { weights, weightTable } from '../src/output/weight.ts';

const t = createTranslator('nl');

const build = (...changes: Change[]) => {
  const settings = makeSettings(dimensions(...changes));
  const model = buildModel(settings, t);
  return { settings, model };
};
const layout = (...changes: Change[]) => {
  const { settings, model } = build(...changes);
  const { addPage } = makeRegister();
  return { settings, model, ...makeSheetLayout({ settings, model, addPage, t }) };
};

test('formatNumber: one decimal, comma for Dutch and point for English', () => {
  const nl = createTranslator('nl').formatNumber;
  const en = createTranslator('en').formatNumber;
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

test('cornerScrewPositions: always at least 2 positions within the part, without NaN', () => {
  const { model } = build();
  for (let height = 20; height <= 400; height++) {
    const positions = model.cornerScrewPositions(height);
    assert.ok(positions.length >= 2, `height=${height}`);
    positions.forEach((position) =>
      assert.ok(Number.isFinite(position) && position >= 0 && position <= height, `height=${height} ${position}`),
    );
  }
});

test('jointScrewsAt: holes lie within the depth of the side wall', () => {
  const { model } = build();
  for (const height of [9, 300, model.cabinet.height - 9]) {
    const depth = model.geometry.backPanelInnerAt(height);
    model
      .jointScrewsAt(height)
      .forEach((position) => assert.ok(position > 0 && position < depth, `${height}: ${position}`));
  }
});

test('parts: unique keys, consecutive numbers, part() and numberOf()', () => {
  const { model } = build();
  const ids = model.parts.map((part) => part.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  model.parts.forEach((part, index) => {
    assert.strictEqual(part.number, index + 1);
    assert.strictEqual(model.numberOf(part.id), index + 1);
    assert.strictEqual(model.part(part.id), part);
  });
  // @ts-expect-error deliberately an id that does not exist
  assert.throws(() => model.part('does-not-exist'), /Unknown part/);
});

test('sheet layout: everything placed, within the sheet, without overlap', () => {
  const { settings, model, allSheets, sheets18, sheets9 } = layout();
  assert.strictEqual(allSheets.length, sheets18.length + sheets9.length);

  const expected = model.parts.reduce((sum, part) => sum + part.quantity, 0);
  const placedCount = allSheets.reduce(
    (sum, entry) => sum + entry.layout.placed.reduce((count, placed) => count + (placed.shapes ? 2 : 1), 0),
    0,
  );
  assert.strictEqual(placedCount, expected);

  allSheets.forEach((entry, index) => {
    const boxes = entry.layout.placed;
    boxes.forEach((placed) => {
      assert.ok(placed.x >= 0 && placed.y >= 0, `sheet ${index + 1}: negative position`);
      assert.ok(
        placed.x + placed.placedWidth <= settings.sheetLength && placed.y + placed.placedHeight <= settings.sheetWidth,
        `sheet ${index + 1}: outside the sheet`,
      );
    });
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlap =
          a.x < b.x + b.placedWidth &&
          b.x < a.x + a.placedWidth &&
          a.y < b.y + b.placedHeight &&
          b.y < a.y + a.placedHeight;
        assert.ok(!overlap, `sheet ${index + 1}: ${a.number} and ${b.number} overlap`);
      }
    }
  });
});

test('sheet layout: pieces with fixed grain are not rotated', () => {
  const { allSheets } = layout();
  allSheets.forEach((entry) =>
    entry.layout.placed
      .filter((placed) => placed.fixedGrain)
      .forEach((placed) => assert.ok(!placed.rotated, `part ${placed.number}`)),
  );
});

test('modules write nothing when loaded: the model can be recomputed with other dimensions', () => {
  const a = build();
  const b = build(['slides.lengthUpper', 300]);
  assert.notStrictEqual(a.model.cabinet.upperDrawer.depth, b.model.cabinet.upperDrawer.depth);
  assert.strictEqual(b.model.cabinet.upperDrawer.depth, 300);
});

test('pair: both shapes within the box and together not larger than the box', () => {
  const triangle: Polygon = [
    [0, 0],
    [100, 0],
    [0, 60],
  ];
  const paired = pair(triangle, 1, 2, 3);
  assert.strictEqual(paired.shapes.length, 2);
  paired.shapes.forEach((shape) =>
    shape.forEach(([x, y]) =>
      assert.ok(x >= -1e-9 && y >= -1e-9 && x <= paired.width + 1e-9 && y <= paired.height + 1e-9),
    ),
  );
  assert.ok(paired.width * paired.height >= 2 * area(triangle));
});

test('sheet layout: only parts with free grain are rotated', () => {
  const { model, allSheets } = layout();
  allSheets.forEach((entry) =>
    entry.layout.placed
      .filter((placed) => placed.rotated)
      .forEach((placed) =>
        assert.strictEqual(
          model.parts.find((part) => part.number === placed.number)!.grain,
          'free',
          `part ${placed.number}`,
        ),
      ),
  );
});

test('sheet layout: default dimensions use no more than 3 + 3 sheets', () => {
  // 9 mm: the one-piece back panel (1596 mm) takes a sheet of its own.
  const { sheets18, sheets9 } = layout();
  assert.ok(sheets18.length <= 3, `sheets 18 mm: ${sheets18.length}`);
  assert.ok(sheets9.length <= 3, `sheets 9 mm: ${sheets9.length}`);
});

test('sawCuts: every cut stays on the sheet and crosses no piece', () => {
  const { settings, allSheets } = layout();
  const kerf = settings.kerf;
  allSheets.forEach((entry, index) => {
    const cuts = sawCuts(entry.layout);
    assert.ok(cuts.length > 0, `sheet ${index + 1}: no cuts`);
    cuts.forEach((cut, order) => {
      assert.ok(cut.from < cut.to, `sheet ${index + 1} cut ${order + 1}: empty cut`);
      const across = cut.direction === 'x' ? settings.sheetLength : settings.sheetWidth;
      const along = cut.direction === 'x' ? settings.sheetWidth : settings.sheetLength;
      assert.ok(cut.position >= 0 && cut.position + kerf <= across + kerf, `sheet ${index + 1}: cut outside the sheet`);
      assert.ok(cut.from >= 0 && cut.to <= along, `sheet ${index + 1}: cut longer than the sheet`);
      entry.layout.placed.forEach((placed) => {
        // the blade covers [position, position + kerf] perpendicular to the cut, [from, to] along the cut
        const [start, end, sideStart, sideEnd] =
          cut.direction === 'x'
            ? [placed.x, placed.x + placed.placedWidth, placed.y, placed.y + placed.placedHeight]
            : [placed.y, placed.y + placed.placedHeight, placed.x, placed.x + placed.placedWidth];
        const crosses = start < cut.position + kerf && cut.position < end && sideStart < cut.to && cut.from < sideEnd;
        assert.ok(!crosses, `sheet ${index + 1}: cut ${order + 1} cuts part ${placed.number}`);
      });
    });
    for (let i = 1; i < cuts.length; i++) {
      assert.ok(cuts[i].depth >= cuts[i - 1].depth, 'order');
    }
  });
});

test('weightTable: weight scales with density and the load left is the slide capacity minus the empty drawer', () => {
  const { settings, model } = build();
  const table = weightTable(model, settings);
  assert.deepStrictEqual(
    table.rows.map((row) => row.key),
    constants.PLYWOOD_TYPES.map((type) => type.key),
  );
  assert.strictEqual(table.slideLoad, constants.SLIDE_MIN_LOAD_KG);
  const book = weights(model);
  for (const row of table.rows) {
    const ratio = row.density / constants.DENSITY;
    assert.ok(Math.abs(row.lowerDrawerWeight - book.lowerDrawerWeight * ratio) < 1e-9, row.key);
    assert.ok(Math.abs(row.upperDrawerWeight - book.upperDrawerWeight * ratio) < 1e-9, row.key);
    assert.strictEqual(row.lowerRemaining, constants.SLIDE_MIN_LOAD_KG - row.lowerDrawerWeight);
    assert.strictEqual(row.upperRemaining, constants.SLIDE_MIN_LOAD_KG - row.upperDrawerWeight);
    // kg/m² = density × thickness; a sheet weighs that times its area.
    table.thicknesses.forEach((thickness, index) => {
      assert.strictEqual(row.perSquareMetre[index], (row.density * thickness) / 1000);
      const sheetArea = (settings.sheetLength * settings.sheetWidth) / 1e6;
      assert.ok(Math.abs(row.perSheet[index] - row.perSquareMetre[index] * sheetArea) < 1e-9);
    });
  }
});

test('the slide load capacity in the texts comes from the constants, not from the catalogues', () => {
  for (const locale of ['nl', 'en'] as const) {
    const catalog = catalogs[locale];
    for (const key of ['assembly.note.weight', 'book.drawerWeightsText'] as const) {
      assert.doesNotMatch(catalog[key], /\d+ kg (per|draag|load)/, `${locale} ${key}`);
      assert.match(catalog[key], /\{slideLoad\}/, `${locale} ${key}`);
    }
  }
  const run = generate(dimensions(), ['--lang', 'nl']);
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    const book = fs.readFileSync(path.join(run.outDir, 'tekeningenboek.html'), 'utf8');
    assert.ok(book.includes(`${t('book.weightHeading')}</h1>`), 'weight page');
    assert.ok(book.includes(`minimaal ${constants.SLIDE_MIN_LOAD_KG} kg per paar`), 'note uses the constant');
  } finally {
    run.cleanUp();
  }
});
