// Property test: for many random dimensions (fixed seed, so every run is the same), the generator either refuses
// them with a message for the user ("dimensions.json: ...") or produces a consistent result: positive part sizes,
// outlines inside their bounding box, every piece on a sheet, and drawings without NaN.
import test from 'node:test';
import assert from 'node:assert';
import { validate, makeSettings } from '../src/config.ts';
import { buildModel } from '../src/model/index.ts';
import { makeRegister, PAGE_WIDTH, PAGE_HEIGHT } from '../src/page.ts';
import makeSheetLayout from '../src/sheet-layout.ts';
import { Svg } from '../src/svg.ts';
import { createTranslator } from '../src/i18n/index.ts';
import { dimensions } from './helpers.ts';
import type { Dimensions, Model, Nesting, Page, Settings } from '../src/types.ts';

interface Result {
  settings: Settings;
  model: Model;
  nesting: Nesting;
  pages: Page[];
}
import drawOverview from '../src/pages/overview.ts';
import drawCheckPage from '../src/pages/check.ts';
import drawViews from '../src/pages/views.ts';
import drawSection from '../src/pages/section.ts';
import drawExplodedCabinet from '../src/pages/exploded-cabinet.ts';
import drawExplodedDrawers from '../src/pages/exploded-drawers.ts';
import drawPartsPages from '../src/pages/parts.ts';

const CASES = 2000;
const DRAW_EVERY = 8; // drawing all pages is slower; draw every 8th accepted case
const TOLERANCE = 1e-6;
const pageModules = [
  drawOverview,
  drawCheckPage,
  drawViews,
  drawSection,
  drawExplodedCabinet,
  drawExplodedDrawers,
  drawPartsPages,
];

// Small deterministic random generator (mulberry32).
function randomGenerator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function randomDimensions(random: () => number): Dimensions {
  const between = (low: number, high: number) => Math.round(low + random() * (high - low));
  const config = dimensions();
  const { height, depth } = (config.installation = {
    width: between(300, 3000),
    height: between(250, 1500),
    depth: between(250, 1500),
  });
  config.ceiling.flatDepth = random() < 0.2 ? 0 : between(0, depth / 2);
  // Mostly plausible values relative to the room (so a good share is accepted), with the full range now and then.
  const wild = random() < 0.2;
  config.layout.lowerCompartmentHeight = wild ? between(40, height) : between(60, height * 0.5);
  config.slides = {
    lengthLower: wild ? between(100, 900) : between(150, depth * 0.9),
    lengthUpper: wild ? between(1, 900) : between(100, depth * 0.5),
    clearance: between(1, 40),
  };
  config.drawers!.battens = random() < 0.5; // the default dimensions have a drawers section
  if (random() < 0.15) {
    config.sheet = { length: between(600, 3000), width: between(300, 1500), kerf: between(1, 10) };
  }
  return config;
}

function checkResult({ settings, model, nesting }: Result, label: string) {
  for (const part of model.parts) {
    assert.ok(part.length > 0 && part.width > 0, `${label}: part ${part.id} ${part.length} × ${part.width}`);
    for (const [u, v] of part.outline || []) {
      assert.ok(Number.isFinite(u) && Number.isFinite(v), `${label}: ${part.id} outline not finite`);
      assert.ok(u >= -TOLERANCE && u <= part.length + 1, `${label}: ${part.id} outline depth ${u} of ${part.length}`);
      assert.ok(v >= -TOLERANCE && v <= part.width + TOLERANCE, `${label}: ${part.id} outline height ${v}`);
    }
  }
  for (const drawer of [model.cabinet.lowerDrawer, model.cabinet.upperDrawer]) {
    assert.ok(drawer.backHeight <= drawer.height, `${label}: ${drawer.position} back higher than the box`);
    assert.ok(drawer.slopeStart >= 0 && drawer.slopeStart <= drawer.depth, `${label}: ${drawer.position} slope`);
  }
  const pieces = model.parts.reduce((sum, part) => sum + part.quantity, 0);
  const placed = nesting.allSheets.reduce(
    (sum, entry) => sum + entry.layout.placed.reduce((count, piece) => count + (piece.shapes ? 2 : 1), 0),
    0,
  );
  assert.strictEqual(placed, pieces, `${label}: not every piece is on a sheet`);
  for (const entry of nesting.allSheets) {
    for (const piece of entry.layout.placed) {
      assert.ok(
        piece.x + piece.placedWidth <= settings.sheetLength && piece.y + piece.placedHeight <= settings.sheetWidth,
        `${label}: piece ${piece.number} outside the sheet`,
      );
    }
  }
}

test(`${CASES} random dimension sets: a clean error or a consistent result`, () => {
  const t = createTranslator('en');
  const random = randomGenerator(20261211);
  let accepted = 0;
  for (let index = 0; index < CASES; index++) {
    const config = randomDimensions(random);
    const label = `case ${index} ${JSON.stringify(config.installation)} ${JSON.stringify(config.ceiling)} ${JSON.stringify(config.layout)} ${JSON.stringify(config.slides)} ${JSON.stringify(config.sheet)}`;
    let result: Result;
    try {
      validate(config, t);
      const settings = makeSettings(config);
      const model = buildModel(settings, t);
      const register = makeRegister();
      const context = { settings, model, addPage: register.addPage, t };
      pageModules.forEach((pageModule) => pageModule(context));
      const nesting = makeSheetLayout(context);
      result = { settings, model, nesting, pages: register.pages };
    } catch (caught) {
      const error = caught as Error;
      assert.match(error.message, /^dimensions\.json: /, `${label}: not a user error: ${error.stack}`);
      continue;
    }
    checkResult(result, label);
    if (accepted++ % DRAW_EVERY === 0) {
      for (const page of result.pages) {
        const svg = new Svg(PAGE_WIDTH, PAGE_HEIGHT, t.formatNumber);
        page.draw(svg);
        assert.doesNotMatch(svg.toString(), /NaN|undefined|Infinity/, `${label}: page "${page.title}"`);
      }
    }
  }
  // The sweep is only meaningful when a good share of the cases gets through.
  assert.ok(accepted >= CASES / 10, `only ${accepted} of ${CASES} cases accepted`);
});
