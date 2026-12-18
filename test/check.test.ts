// Check measurements sheet: where to measure in the installation space and what the room and the cabinet need there.
import test from 'node:test';
import assert from 'node:assert';
import { makeSettings } from '../src/config.ts';
import { buildModel } from '../src/model/index.ts';
import { checkMeasurements } from '../src/model/check.ts';
import { createTranslator } from '../src/i18n/index.ts';
import { FRONT_THICKNESS, CHECK_MAX_STATIONS } from '../src/constants.ts';
import { dimensions } from './helpers.ts';
import type { Dimensions } from '../src/types.ts';

const t = createTranslator('en');

function build(config: Dimensions) {
  const settings = makeSettings(config);
  const model = buildModel(settings, t);
  return { settings, model, check: checkMeasurements(settings, model) };
}

const noFlatCeiling = dimensions(
  ['installation.width', 1060],
  ['installation.height', 590],
  ['installation.depth', 925],
  ['ceiling.flatDepth', 0],
  ['slides.lengthUpper', 300],
);

test('check measurements: a roof without flat ceiling gives the roof height and the cabinet height at the front', () => {
  const { model, check } = build(noFlatCeiling);
  const front = check.heights[0];
  assert.strictEqual(front.depth, 0);
  assert.strictEqual(front.expected, 590);
  assert.strictEqual(front.minimum, model.cabinet.height);
  assert.deepStrictEqual(
    check.heights.map((point) => point.depth),
    [0, 100, 200, 300, 400, 500, 600, 700, 800, 900],
  );
  // The roof falls linearly from the full height at the front to the floor at the installation depth.
  for (const point of check.heights) {
    assert.ok(Math.abs(point.expectedRaw - 590 * (1 - point.depth / 925)) < 1e-9);
  }
  assert.deepStrictEqual(check.floorDepth, {
    expected: 925,
    minimum: Math.ceil(model.geometry.backPanelOuterAt(0) + 9),
  });
  for (const width of check.widths) {
    assert.strictEqual(width.expected, 1060);
    assert.strictEqual(width.minimum, model.cabinet.width);
  }
});

test('check measurements: the minimum under the slope is where the outside of the back panel is', () => {
  const { model, check } = build(noFlatCeiling);
  for (const point of check.heights.filter((candidate) => candidate.minimumRaw < model.cabinet.height)) {
    assert.ok(Math.abs(model.geometry.backPanelOuterAt(point.minimumRaw) - (point.depth - FRONT_THICKNESS)) < 1e-9);
  }
  const margin = check.smallestMargin;
  assert.ok(margin !== null && margin > 0 && margin < 5, `margin ${margin}`);
});

test('check measurements: the end of the flat ceiling replaces a measuring point close to it', () => {
  const { check } = build(dimensions(['ceiling.flatDepth', 70]));
  const depths = check.heights.map((point) => point.depth);
  assert.ok(depths.includes(70), depths.join(','));
  assert.ok(!depths.includes(100), depths.join(','));
  assert.strictEqual(depths[0], 0);
  // Under the flat ceiling the full room height is expected.
  assert.strictEqual(check.heights[1].expected, dimensions().installation.height);
});

test('check measurements: the cabinet never needs more than the room offers, and the count stays limited', () => {
  for (const [width, height, depth, flatDepth, lower, upper] of [
    [1600, 700, 800, 70, 650, 350],
    [1060, 590, 925, 0, 650, 300],
    [900, 1200, 1500, 400, 900, 600],
    [2400, 900, 1000, 150, 650, 350],
  ]) {
    const config = dimensions(
      ['installation.width', width],
      ['installation.height', height],
      ['installation.depth', depth],
      ['ceiling.flatDepth', flatDepth],
      ['slides.lengthLower', lower],
      ['slides.lengthUpper', upper],
    );
    const { check } = build(config);
    assert.ok(check.heights.length <= CHECK_MAX_STATIONS + 1, `${check.heights.length} points`);
    for (const point of [...check.heights, check.floorDepth, ...check.widths]) {
      assert.ok(point.minimum <= point.expected, `${JSON.stringify(point)}`);
    }
  }
});
