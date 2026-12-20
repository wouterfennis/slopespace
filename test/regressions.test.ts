// Regression tests for bugs found in the review of 2026-12-11. Each test fails on the code before the fix.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import * as constants from '../src/constants.ts';
import { loadConfig, validate, makeSettings } from '../src/config.ts';
import { buildModel } from '../src/model/index.ts';
import { makeRegister } from '../src/page.ts';
import makeSheetLayout from '../src/sheet-layout.ts';
import { createTranslator, catalogs } from '../src/i18n/index.ts';
import { dimensions, generate } from './helpers.ts';
import type { Change } from './helpers.ts';
import type { Dimensions, PageContext, Point, Polygon } from '../src/types.ts';
import os from 'node:os';
import { makePartsList } from '../src/output/parts-list.ts';
import { prism, fitIsometric, explodedView } from '../src/svg.ts';
import { pair, pairCuts } from '../src/nesting.ts';
import { slopeEdges } from '../src/pages/finishing.ts';
import { hardwareParams } from '../src/hardware.ts';
import drawSection from '../src/pages/section.ts';
import drawViews from '../src/pages/views.ts';
import drawExplodedCabinet from '../src/pages/exploded-cabinet.ts';
import drawExplodedDrawers from '../src/pages/exploded-drawers.ts';
import drawPartsPages from '../src/pages/parts.ts';
import type { ExplodedItem, Svg } from '../src/svg.ts';

// A stand-in for Svg that only records the calls a test looks at.
const fakeSvg = (methods: Partial<Svg>) => methods as Svg;

const t = createTranslator('en');

// Validates and builds the model and the sheet layout, like the generator does.
function buildAll(config: unknown) {
  validate(config, t);
  const settings = makeSettings(config);
  const model = buildModel(settings, t);
  const register = makeRegister();
  const context = { settings, model, addPage: register.addPage, t };
  const nesting = makeSheetLayout(context);
  return { settings, model, nesting, pages: register.pages };
}

// Draws one page module into a recording svg and returns the recorded calls.
function recordPage(pageModule: (context: PageContext) => void, config: Dimensions) {
  const settings = makeSettings(config);
  const model = buildModel(settings, t);
  const calls: { name: string | symbol; args: unknown[] }[] = [];
  // Every Svg method records its call; formatNumber is the real one.
  const target: Record<string | symbol, unknown> = { formatNumber: t.formatNumber };
  const svg = new Proxy(target, {
    get: (target, name) => target[name] ?? ((...args: unknown[]) => calls.push({ name, args })),
  }) as unknown as Svg;
  const pages: ((svg: Svg) => void)[] = [];
  pageModule({ settings, model, addPage: (title, scale, draw) => pages.push(draw), t });
  pages.forEach((draw) => draw(svg));
  return { model, calls, texts: calls.filter((call) => call.name === 'text').map((call) => String(call.args[2])) };
}

test('a low compartment under a high roof: the drawer back is never higher than the box', () => {
  const { model } = buildAll(dimensions(['layout.lowerCompartmentHeight', constants.MIN_COMPARTMENT]));
  const drawer = model.cabinet.lowerDrawer;
  assert.ok(drawer.backHeight <= drawer.height, `back ${drawer.backHeight} > box ${drawer.height}`);
  assert.strictEqual(drawer.isSloped, false);
  const side = model.part('drawerSideLower');
  assert.strictEqual(side.outline!.length, 4, 'a rectangle');
  side.outline!.forEach(([depth, fromTop]) => {
    assert.ok(depth >= 0 && depth <= side.length, `depth ${depth}`);
    assert.ok(fromTop >= 0 && fromTop <= side.width, `height ${fromTop}`);
  });
  assert.strictEqual(model.part('drawerBackLower').width, drawer.height);
});

test('a rectangular upper drawer side is not cut as a pair', () => {
  // A very short upper slide under a deep flat ceiling leaves the upper drawer box its full height at the back.
  const { model, nesting } = buildAll(
    dimensions(['ceiling.flatDepth', 150], ['layout.lowerCompartmentHeight', 200], ['slides.lengthUpper', 100]),
  );
  assert.strictEqual(model.cabinet.upperDrawer.isSloped, false);
  assert.strictEqual(model.part('drawerSideUpper').pairEdge, undefined);
  const placed = nesting.allSheets.flatMap((entry) => entry.layout.placed);
  assert.strictEqual(placed.filter((piece) => piece.number === model.numberOf('drawerSideUpper')).length, 2);
});

test('a part that only fits across the grain gives a clear, translated error', () => {
  // The base is 1388 mm deep: it fits on a 2440 × 1220 sheet only when rotated, and its grain may not be rotated.
  const config = dimensions(
    ['installation.width', 1102],
    ['installation.height', 807],
    ['installation.depth', 1416],
    ['ceiling.flatDepth', 330],
    ['layout.lowerCompartmentHeight', 300],
    ['slides.lengthUpper', 300],
  );
  assert.throws(() => buildAll(config), /^Error: dimensions\.json: part 3 \(Base of cabinet, .*across the grain/);
  const dutch = createTranslator('nl');
  const settings = makeSettings(config);
  const model = buildModel(settings, dutch);
  assert.throws(
    () => makeSheetLayout({ settings, model, addPage: () => 0, t: dutch }),
    /onderdeel 3 .*dwars op de nerf/,
  );
});

test('a pair of parts that does not fit on the sheet gives a clear error, not "Does not fit"', () => {
  // The side walls are cut as a pair; on this small sheet the pair (823 × 701 mm) does not fit.
  const config = dimensions(['sheet.length', 600], ['sheet.width', 700]);
  assert.throws(
    () => buildAll(config),
    (error: Error) => {
      assert.match(error.message, /^dimensions\.json: part \d+ \(.*\(2×, pair\)/);
      return true;
    },
  );
});

test('the back panel is one piece over the full cabinet width, screwed along every joint and both sides', () => {
  for (const flatDepth of [70, 0]) {
    const { model, nesting } = buildAll(
      dimensions(['ceiling.flatDepth', flatDepth], ['layout.lowerCompartmentHeight', 200]),
    );
    const backPanel = model.part('backPanel');
    assert.strictEqual(backPanel.quantity, 1);
    assert.strictEqual(backPanel.length, model.cabinet.width);
    const placed = nesting.allSheets.flatMap((entry) => entry.layout.placed);
    assert.strictEqual(placed.filter((piece) => piece.number === backPanel.number).length, 1);
  }
  const partsList = makePartsList;
  const { settings, model, nesting } = buildAll(dimensions());
  const rows = partsList({ settings, model, nesting, t });
  const screwsAlong = (length: number) => Math.round(length / constants.SCREW_PITCH);
  const expected =
    model.jointHeights.length * screwsAlong(model.cabinet.width) + 2 * screwsAlong(model.backPanelLength);
  const row = rows.find((cells) => String(cells[0]).includes('(back panel)'));
  assert.match(String(row![2]), new RegExp(`^${expected} needed`));
});

test('there is no divider: the upper drawer and the gap between the fronts follow the boundary between the drawers', () => {
  for (const flatDepth of [70, 0]) {
    const { model } = buildAll(dimensions(['ceiling.flatDepth', flatDepth], ['layout.lowerCompartmentHeight', 200]));
    const { cabinet } = model;
    // The types already rule out a 'divider' id; this guards the parts the code really builds.
    assert.ok(!model.parts.some((part) => (part.id as string) === 'divider'), 'no divider part');
    assert.strictEqual(cabinet.drawerBoundary, constants.THICKNESS + cabinet.lowerCompartment);
    assert.strictEqual(cabinet.upperDrawer.bottom, cabinet.drawerBoundary + constants.DRAWER_CLEARANCE_BOTTOM);
    // Base, both compartments and (if any) the top fill the cabinet height exactly.
    const top = model.geometry.hasTop ? constants.THICKNESS : 0;
    assert.strictEqual(constants.THICKNESS + cabinet.lowerCompartment + cabinet.upperCompartment + top, cabinet.height);
    const gapMiddle = cabinet.lowerFrontPanel.height + constants.GAP / 2;
    assert.ok(
      Math.abs(gapMiddle - cabinet.drawerBoundary) <= 1,
      `gap at ${gapMiddle}, boundary ${cabinet.drawerBoundary}`,
    );
    // Joints only at the base and the top.
    assert.strictEqual(model.jointHeights.length, model.geometry.hasTop ? 2 : 1);
  }
});

test('sheet counts use the singular for one sheet, in both languages', () => {
  const english = createTranslator('en');
  const dutch = createTranslator('nl');
  assert.strictEqual(english.plural(1, 'sheets.one', 'sheets.other', { thickness: 18 }), '1 sheet of 18 mm');
  assert.strictEqual(english.plural(2, 'sheets.one', 'sheets.other', { thickness: 18 }), '2 sheets of 18 mm');
  assert.strictEqual(dutch.plural(1, 'sheets.one', 'sheets.other', { thickness: 18 }), '1 plaat 18 mm');
  assert.strictEqual(dutch.plural(2, 'sheets.one', 'sheets.other', { thickness: 18 }), '2 platen 18 mm');
  // A cabinet whose 18 mm parts fit on one sheet (1060 × 590 × 925, no ceiling).
  const config = dimensions(
    ['installation.width', 1060],
    ['installation.height', 590],
    ['installation.depth', 925],
    ['ceiling.flatDepth', 0],
    ['slides.lengthUpper', 250],
  );
  const run = generate(config, ['--lang', 'nl']);
  try {
    assert.strictEqual(run.status, 0, run.stderr);
    assert.match(run.stdout, /bladen, 1 plaat 18 mm en 2 platen 9 mm\./);
    assert.match(
      fs.readFileSync(path.join(run.outDir, 'tekeningenboek.html'), 'utf8'),
      /1 plaat 18 mm en 2 platen 9 mm/,
    );
  } finally {
    run.cleanUp();
  }
});

test('sections that are null, missing or not an object give a clear error', () => {
  const cases: [Change, string][] = [
    [['drawers', null], 'drawers'],
    [['project', null], 'project'],
    [['installation', null], 'installation'],
    [['slides', 5], 'slides'],
    [['sheet', [1, 2]], 'sheet'],
  ];
  for (const [change, section] of cases) {
    assert.throws(() => validate(dimensions(change), t), new RegExp(`"${section}" is missing or is not an object`));
  }
  assert.throws(() => validate([], t), /must contain one JSON object/);
  assert.throws(() => validate(null, t), /must contain one JSON object/);
});

test('project.date must exist in the calendar', () => {
  for (const date of ['2026-13-45', '2026-02-30', '2026-00-10', '26-01-01']) {
    assert.throws(() => validate(dimensions(['project.date', date]), t), /existing date/, date);
  }
  for (const date of ['2024-02-29', '2026-12-31']) {
    validate(dimensions(['project.date', date]), t);
  }
});

test('the old Dutch keys are no longer read', () => {
  const config = dimensions() as unknown as Record<string, unknown>;
  config.inbouwruimte = { breedte: 1600, hoogte: 700, diepte: 800 };
  delete config.installation;
  assert.throws(() => validate(config, t), /"installation" is missing or is not an object/);
});

test('a lower compartment that fills the cabinet: no room for the upper compartment', () => {
  // Cabinet 698 high: base 18 + top 18 leave 662 inside; 670 leaves nothing for the upper drawer.
  const run = generate(dimensions(['layout.lowerCompartmentHeight', 670]));
  try {
    assert.strictEqual(run.status, 1);
    assert.match(run.stderr, /leaves no room for the upper compartment/);
  } finally {
    run.cleanUp();
  }
});

test('a slide shorter than the drawer front and back panel together gives a clear error', () => {
  for (const keyPath of ['slides.lengthLower', 'slides.lengthUpper']) {
    assert.throws(
      () => buildAll(dimensions([keyPath, 2 * constants.THICKNESS])),
      new RegExp(`"${keyPath.replace('.', '\\.')}" \\(${2 * constants.THICKNESS} mm\\) is too short`),
    );
  }
});

test('the exploded cabinet shows the side walls the right way up (deep at the bottom)', () => {
  const { model, calls } = recordPage(drawExplodedCabinet, dimensions());
  assert.deepStrictEqual(model.sideWallProfile[0], [0, model.cabinet.height]);
  const bottomDepth = model.geometry.backPanelInnerAt(0);
  // The side wall profile is the outline the exploded view extrudes; at height 0 it must be as deep as the base.
  const atBottom = model.sideWallProfile.filter(([, height]) => height === 0).map(([depth]) => depth);
  assert.ok(
    atBottom.some((depth) => Math.abs(depth - bottomDepth) < 1e-9),
    `bottom depths ${atBottom}`,
  );
  assert.ok(calls.some((call) => call.name === 'polygon'));
});

test('prism draws the same visible faces whichever way the outline runs', () => {
  const project = fitIsometric(
    [
      [0, 0, 0],
      [100, 100, 100],
    ],
    0,
    0,
    500,
    500,
  );
  const faces = (outline: Polygon) => {
    const drawn: string[] = [];
    prism(
      fakeSvg({ polygon: (points) => void drawn.push(JSON.stringify(points)) }),
      project,
      0,
      18,
      outline,
      '#e6cf9f',
    );
    return drawn.sort();
  };
  // A side wall: deep at the bottom, shallow at the top (like the cabinet side walls).
  const counterClockwise: Polygon = [
    [0, 0],
    [80, 0],
    [20, 100],
    [0, 100],
  ];
  const clockwise = [...counterClockwise].reverse();
  assert.ok(faces(counterClockwise).length > 1, 'edge faces are drawn, not only the end face');
  assert.deepStrictEqual(faces(clockwise).length, faces(counterClockwise).length);
  // The visible faces are the same quadrilaterals; only the order of their corners may differ.
  const corners = (list: string[]) => list.map((face) => JSON.parse(face).map(String).sort().join(' ')).sort();
  assert.deepStrictEqual(corners(faces(clockwise)), corners(faces(counterClockwise)));
});

test('exploded views draw panels that are in front later: the front panel covers the side wall edge', () => {
  const project = fitIsometric(
    [
      [0, -10, 0],
      [1060, 900, 570],
    ],
    0,
    0,
    1000,
    700,
  );
  const width = 1056;
  // Right side wall (deep, behind the front panel) and the overlay front panel over the full width, as in the overview.
  const sideWall: ExplodedItem = {
    x: [width - 18, width],
    outline: [
      [0, 0],
      [894, 0],
      [1, 570],
      [0, 570],
    ],
    color: '#aaaaaa',
  };
  const frontPanel: ExplodedItem = {
    x: [0, width],
    outline: [
      [-9, 0],
      [0, 0],
      [0, 314],
      [-9, 314],
    ],
    color: '#cccccc',
  };
  for (const items of [
    [sideWall, frontPanel],
    [frontPanel, sideWall],
  ]) {
    const fills: (string | undefined)[] = [];
    explodedView(
      fakeSvg({ polygon: (points, options) => void fills.push(options?.fill), line: () => {} }),
      project,
      items,
      false,
    );
    const lastSideWall = Math.max(...['#aaaaaa', '#b8b8b8', '#8b8b8b'].map((fill) => fills.lastIndexOf(fill)));
    const firstFrontPanel = Math.min(
      ...['#cccccc', '#dcdcdc', '#a7a7a7'].map((fill) => fills.indexOf(fill)).filter((index) => index >= 0),
    );
    assert.ok(lastSideWall < firstFrontPanel, `side wall drawn after the front panel: ${fills.join(' ')}`);
  }
});

test('texts follow the constants and the model instead of fixed numbers', () => {
  const section = recordPage(drawSection, dimensions());
  assert.ok(section.texts.includes(`front panel ${constants.FRONT_THICKNESS}`), 'front panel thickness label');
  assert.ok(section.texts.includes(`drawer front ${constants.THICKNESS}`), 'drawer front thickness label');

  for (const flatDepth of [70, 0]) {
    const views = recordPage(
      drawViews,
      dimensions(['ceiling.flatDepth', flatDepth], ['layout.lowerCompartmentHeight', 200]),
    );
    const heightNote = views.texts.find((text) => text.startsWith('Installation space H'));
    const buildUp = /\(([\d+.]+)\)$/.exec(heightNote!)![1];
    const sum = buildUp.split('+').reduce((total, part) => total + Number(part), 0);
    assert.strictEqual(sum, views.model.cabinet.height, `flatDepth ${flatDepth}: ${heightNote}`);
  }

  // Every equation in the height note must add up, also when the roof makes the cabinet lower than the room.
  for (const config of [
    dimensions(['ceiling.flatDepth', 70]),
    dimensions(['ceiling.flatDepth', 0], ['layout.lowerCompartmentHeight', 200]),
    dimensions(
      ['installation.width', 1055],
      ['installation.height', 585],
      ['installation.depth', 925],
      ['ceiling.flatDepth', 0],
      ['slides.lengthUpper', 250],
    ),
  ]) {
    const views = recordPage(drawViews, config);
    const heightNote = views.texts.find((text) => text.startsWith('Installation space H'));
    const subtraction = /H (\d+) − (\d+) mm = cabinet (\d+)/.exec(heightNote!);
    if (subtraction) {
      const [, room, clearance, cabinetHeight] = subtraction.map(Number);
      assert.strictEqual(room - clearance, cabinetHeight, heightNote);
    }
    assert.ok(heightNote!.includes(String(views.model.cabinet.height)), heightNote);
  }

  const wide = dimensions(['installation.width', 2400], ['installation.height', 900], ['installation.depth', 1000]);
  wide.ceiling.flatDepth = 150;
  wide.layout.lowerCompartmentHeight = 350;
  const exploded = recordPage(drawExplodedCabinet, wide);
  const counts = exploded.model.jointHeights.map((height) => exploded.model.jointScrewsAt(height).length);
  assert.ok(
    exploded.texts.includes(`(${counts.slice(0, -1).join(', ')} and ${counts.at(-1)} per corner, pre-drilled).`),
    `screws per corner ${counts}`,
  );
});

test('no fixed design numbers left in the catalogue texts that come from constants', () => {
  // Values that live in src/constants.ts must reach the texts as parameters, never as literals.
  const catalog = catalogs.en;
  const offenders = Object.entries(catalog).filter(([, text]) =>
    /\b(18|9) mm (and|plywood|with|,)|\b160 mm|\b(8|2) (screws|holes|per batten)|\b3 mm (gap|below)|\b40 mm high|\b45 mm (wide|slides)/.test(
      text,
    ),
  );
  assert.deepStrictEqual(offenders, []);
});

test('no screw, bolt or drill sizes left in the catalogue texts', () => {
  // Screw sizes (4.5×50), hole diameters (Ø3.5), bolt threads (M4) and slide ratings come from src/constants.ts.
  const hardwareLiteral = /\d+(?:[.,]\d+)?×\d+|Ø\s?\d|\bM\d|≥ ?\d+ kg/;
  for (const locale of ['en', 'nl'] as const) {
    const catalog = catalogs[locale];
    const offenders = Object.entries(catalog).filter(([, text]) => hardwareLiteral.test(text));
    assert.deepStrictEqual(offenders, [], locale);
  }
});

test('hardware sizes in the texts follow the constants, with a decimal comma in Dutch', () => {
  const english = hardwareParams(createTranslator('en').formatNumber);
  const dutch = hardwareParams(createTranslator('nl').formatNumber);
  const { diameter, length } = constants.SCREWS.drawerCorner;
  assert.strictEqual(english.cornerScrew, `${diameter}×${length}`);
  assert.strictEqual(dutch.cornerScrew, `${String(diameter).replace('.', ',')}×${length}`);
  const assembly = recordPage(drawExplodedDrawers, dimensions());
  assert.ok(
    assembly.texts.some((text) => text.includes(`${diameter}×${length}`)),
    'corner screw size on the drawing',
  );
});

test('a dimensions file with a byte order mark is read', () => {
  const file = path.join(os.tmpdir(), `slopespace-bom-${process.pid}.json`);
  fs.writeFileSync(file, `\uFEFF${JSON.stringify(dimensions())}`);
  try {
    assert.strictEqual(loadConfig(file, t).installation.width, dimensions().installation.width);
  } finally {
    fs.rmSync(file, { force: true });
  }
});

// Issue #10: on a sloped drawer side, the overall height and the back-edge height were drawn on one line, so they read
// as a chain to add up (248 + 65) instead of two heights from the bottom edge. The page that shows how to finish the
// pairs has dimensions on all four sides of a block, so it is checked too (with and without a flat ceiling).
test('no two dimension lines on a parts sheet or the pairs page lie on top of each other', () => {
  const pages: { title: string; draw: (svg: Svg) => void }[] = [];
  const problems: string[] = [];
  for (const config of [dimensions(), dimensions(['ceiling.flatDepth', 0])]) {
    const settings = makeSettings(config);
    const model = buildModel(settings, t);
    for (const pageModule of [drawPartsPages, makeSheetLayout]) {
      pageModule({ settings, model, addPage: (title, scale, draw) => pages.push({ title, draw }), t });
    }
  }
  for (const page of pages) {
    // Each dimension as the line it is drawn on: the edge points moved along the normal by the offset (as in Svg).
    const lines: { label: string; across: number; from: number; to: number; vertical: boolean }[] = [];
    const svg = new Proxy({ formatNumber: t.formatNumber } as Record<string | symbol, unknown>, {
      get: (target, name) =>
        target[name] ??
        ((...args: unknown[]) => {
          if (name !== 'dimension') {
            return;
          }
          const [x1, y1, x2, y2, offset, label] = args as [number, number, number, number, number, string];
          const length = Math.hypot(x2 - x1, y2 - y1);
          const vertical = Math.abs(x2 - x1) < 1e-6;
          const across = vertical ? x1 - ((y2 - y1) / length) * offset : y1 + ((x2 - x1) / length) * offset;
          const [from, to] = vertical ? [Math.min(y1, y2), Math.max(y1, y2)] : [Math.min(x1, x2), Math.max(x1, x2)];
          lines.push({ label, across, from, to, vertical });
        }),
    }) as unknown as Svg;
    page.draw(svg);
    const overlaps = lines.flatMap((a, index) =>
      lines
        .slice(index + 1)
        .filter(
          (b) =>
            a.vertical === b.vertical &&
            Math.abs(a.across - b.across) < 1 &&
            Math.min(a.to, b.to) - Math.max(a.from, b.from) > 1,
        )
        .map((b) => `${page.title}: ${a.label} and ${b.label}`),
    );
    problems.push(...overlaps);
  }
  assert.deepStrictEqual(problems, []);
});

// Issue #10: the saw page only gave the size of a pair block (two parts nested along the diagonal), not what to do
// with it, so the block size was taken for the size of a part.
for (const flatDepth of [70, 0]) {
  test(`a pair block (flat ceiling ${flatDepth}): the diagonal and the finishing cuts give the finished pieces`, () => {
    const kerf = 3;
    const { model } = buildAll(dimensions(['sheet.kerf', kerf], ['ceiling.flatDepth', flatDepth]));
    for (const id of ['drawerSideUpper', 'sideWall'] as const) {
      const part = model.part(id);
      assert.ok(part.pairEdge, `${id} is cut as a pair`);
      const block = pair(part.outline!, ...part.pairEdge, kerf);
      const cuts = pairCuts(block.shapes, ...part.pairEdge, block.width, block.height, kerf);
      // The diagonal runs from edge to edge of the block.
      for (const [u, v] of cuts.diagonal) {
        const onEdge = [u, block.width - u, v, block.height - v].some((gap) => Math.abs(gap) < 1e-6);
        assert.ok(onEdge, `${id}: diagonal ends at (${u}; ${v})`);
      }
      block.shapes.forEach((shape, index) => {
        const us = shape.map((point) => point[0]);
        const vs = shape.map((point) => point[1]);
        // The piece itself has the finished size (the parts list rounds to whole millimetres) ...
        assert.ok(Math.abs(Math.max(...us) - Math.min(...us) - part.length) <= 0.5, `${id} piece ${index}: length`);
        assert.ok(Math.abs(Math.max(...vs) - Math.min(...vs) - part.width) <= 0.5, `${id} piece ${index}: width`);
        // ... and every finishing cut lies on its outer edge, so cutting there leaves that size.
        const { toLength, toHeight } = cuts.pieces[index];
        const onOuterEdge = (edges: [Point, Point][], axis: 0 | 1, values: number[]) =>
          edges.every(([a]) => a[axis] === Math.min(...values) || a[axis] === Math.max(...values));
        assert.ok(onOuterEdge(toLength, 0, us), `${id} piece ${index}: cut to length`);
        assert.ok(onOuterEdge(toHeight, 1, vs), `${id} piece ${index}: cut to height`);
      });
      if (id === 'drawerSideUpper') {
        // Waste at the back (the drawer is shorter than the block) and above the flat top at the front.
        assert.ok(cuts.pieces.every((piece) => piece.toLength.length === 1 && piece.toHeight.length === 1));
      } else {
        // The side walls end in a point on the diagonal and lose at most a sliver: no extra cuts.
        assert.ok(cuts.pieces.every((piece) => piece.toLength.length === 0 && piece.toHeight.length === 0));
      }
    }
  });
}

test('the saw page shows in bold the size to saw and points the sloped parts to the finishing page', () => {
  const config = dimensions();
  const { model, calls, texts } = recordPage(makeSheetLayout, config);
  const titles: string[] = [];
  makeSheetLayout({ settings: makeSettings(config), model, addPage: (title) => titles.push(title), t });
  // The finishing page comes right after the sheets; the pages of this module are numbered from 1 here.
  const finishingPage = titles.indexOf(t('finishing.title')) + 1;
  assert.strictEqual(finishingPage, titles.length, 'the finishing page is the last page of the sheet layout');
  const textCalls = calls.filter((call) => call.name === 'text');
  const weightOf = (text: string) =>
    textCalls
      .filter((call) => call.args[2] === text)
      .map((call) => (call.args[3] as { weight?: string } | undefined)?.weight ?? 'normal');

  // Upper drawer sides: a pair block. Bold is the block to saw; the finished size is small, after "becomes".
  const side = model.part('drawerSideUpper');
  const block = pair(side.outline!, ...side.pairEdge!, config.sheet.kerf);
  const blockSize = `${block.width} × ${block.height}`;
  const finished = t('finishing.finished', { count: 2, length: side.length, width: side.width });
  assert.deepStrictEqual(weightOf(blockSize), ['bold'], 'block size in bold on the sheet');
  assert.ok(weightOf(t('sheetLayout.becomes', { finished })).every((weight) => weight !== 'bold'));
  // Lower drawer sides: single sloped parts, sawn as a rectangle, finished with one sloped cut.
  const lower = model.part('drawerSideLower');
  const drawer = model.cabinet.lowerDrawer;
  assert.ok(drawer.isSloped, 'the default lower drawer is sloped');
  assert.deepStrictEqual(slopeEdges(lower).length, 1, 'one sloped cut on the lower drawer side');
  assert.ok(weightOf(`${lower.length} × ${lower.width}`).every((weight) => weight === 'bold'));

  for (const expected of [
    t('sheetLayout.finish', { page: finishingPage }),
    t('finishing.step.block', { width: block.width, height: block.height, sheets: '1' }),
    t('finishing.step.toLength', { length: t.formatNumber(side.length) }),
    t('finishing.step.toHeight', { width: t.formatNumber(side.width) }),
    t('finishing.heading', {
      number: lower.number,
      name: lower.name,
      finished: t('finishing.finished', { count: lower.quantity, length: lower.length, width: lower.width }),
    }),
  ]) {
    assert.ok(texts.includes(expected), `missing: "${expected}"`);
  }
  // The marks to draw the sloped cut of the lower side: its back edge from the bottom and the slope from the back.
  const labels = calls.filter((call) => call.name === 'dimension').map((call) => call.args[5]);
  for (const mark of [drawer.backHeight, drawer.depth - drawer.slopeStart]) {
    assert.ok(labels.includes(t.formatNumber(mark)), `mark ${mark} for the lower drawer side`);
  }
});
