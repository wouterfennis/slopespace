// The domain types in src/types.ts against the real objects. Two directions:
// - compile time (npm run typecheck): what the code builds can be assigned to the declared type, so every declared
//   field exists with a fitting type;
// - run time (this test): the declared type lists every key the object really has, so no field is missing from it.
import test from 'node:test';
import assert from 'node:assert';
import { makeSettings } from '../src/config.js';
import { buildModel } from '../src/model/index.js';
import { checkMeasurements } from '../src/model/check.js';
import { makeRegister } from '../src/page.js';
import makeSheetLayout from '../src/sheet-layout.js';
import { createTranslator } from '../src/i18n/index.js';
import { dimensions } from './helpers.js';
import type {
  Cabinet,
  CheckMeasurements,
  Cut,
  Dimensions,
  Drawer,
  Geometry,
  Model,
  Nesting,
  Page,
  Part,
  PlacedItem,
  Settings,
  SheetEntry,
  SheetLayout,
  Translator,
} from '../src/types.ts';

// A Record over all keys of a type: tsc refuses a missing or an extra key, so the list always matches the type.
type KeyList<T> = Record<keyof T, true>;

const SETTINGS_KEYS: KeyList<Settings> = {
  config: true,
  installation: true,
  flatDepth: true,
  slideLengthLower: true,
  slideLengthUpper: true,
  slideClearance: true,
  sheetLength: true,
  sheetWidth: true,
  kerf: true,
  battens: true,
  date: true,
};
const GEOMETRY_KEYS: KeyList<Geometry> = {
  slope: true,
  roofAngle: true,
  bevelAngle: true,
  space: true,
  backPanelHorizontalThickness: true,
  ceilingDepthAt: true,
  backPanelOuterAt: true,
  backPanelInnerAt: true,
  highestDrawerSideAt: true,
  hasTop: true,
  cabinetHeight: true,
};
const MODEL_KEYS: KeyList<Model> = {
  ...GEOMETRY_KEYS,
  hasBattens: true,
  cabinet: true,
  frontPanelScrews: true,
  jointHeights: true,
  jointScrewsAt: true,
  cornerScrewPositions: true,
  drawerSideProfile: true,
  sideWallOutline: true,
  sideWallProfile: true,
  backPanelLength: true,
  parts: true,
  part: true,
  numberOf: true,
};
const CABINET_KEYS: KeyList<Cabinet> = {
  width: true,
  height: true,
  innerWidth: true,
  boxWidth: true,
  boxInnerWidth: true,
  slideClearance: true,
  lowerCompartment: true,
  upperCompartment: true,
  drawerBoundary: true,
  lowerDrawer: true,
  upperDrawer: true,
  lowerFrontPanel: true,
  upperFrontPanel: true,
  handleCentres: true,
  maxSlideLength: true,
};
const DRAWER_KEYS: KeyList<Drawer> = {
  position: true,
  depth: true,
  bottom: true,
  compartment: true,
  height: true,
  slideTop: true,
  backHeight: true,
  isSloped: true,
  slopeStart: true,
  battenPositions: true,
};
const PART_KEYS: KeyList<Part> = {
  id: true,
  number: true,
  name: true,
  quantity: true,
  length: true,
  width: true,
  thickness: true,
  material: true,
  note: true,
  grain: true,
  outline: true,
  pairEdge: true,
};
const CHECK_KEYS: KeyList<CheckMeasurements> = {
  heights: true,
  floorDepth: true,
  widths: true,
  smallestMargin: true,
  cabinetFloorDepth: true,
  cabinetTopDepth: true,
  roofHeightAt: true,
  cabinetHeightAt: true,
};
const SHEET_LAYOUT_KEYS: KeyList<SheetLayout> = { freeRectangles: true, placed: true, cuts: true, order: true };
const SHEET_ENTRY_KEYS: KeyList<SheetEntry> = { layout: true, material: true, percent: true };
const PLACED_KEYS: KeyList<PlacedItem> = {
  number: true,
  name: true,
  width: true,
  height: true,
  fixedGrain: true,
  area: true,
  shapes: true,
  x: true,
  y: true,
  placedWidth: true,
  placedHeight: true,
  rotated: true,
};
const CUT_KEYS: KeyList<Cut> = { direction: true, position: true, from: true, to: true, depth: true };

// Every key of every object must be in the list (keys the list has but an object leaves out are allowed only when
// the type marks them optional; tsc checks the rest).
function assertKnownKeys(objects: object[], list: object, name: string) {
  const known = new Set(Object.keys(list));
  const unknown = new Set(objects.flatMap((object) => Object.keys(object)).filter((key) => !known.has(key)));
  assert.deepStrictEqual([...unknown], [], `${name}: keys missing from the type`);
}

// Builds everything for one set of dimensions, with the declared types.
// The two @ts-expect-error lines are gaps in what tsc can infer from JavaScript; they go when i18n and model become
// TypeScript (plan 09, phase 9.4), and tsc then reports the unused directive so they cannot be forgotten.
function build(config: Dimensions) {
  // @ts-expect-error JavaScript infers locale as string, not Locale.
  const t: Translator = createTranslator('en');
  const settings: Settings = makeSettings(config);
  // @ts-expect-error JavaScript infers outlines as any[][], not [number, number][].
  const model: Model = buildModel(settings, t);
  const register = makeRegister();
  const pages: Page[] = register.pages;
  const nesting: Nesting = makeSheetLayout({ settings, model, addPage: register.addPage, t });
  const check: CheckMeasurements = checkMeasurements(settings, model);
  return { settings, model, pages, nesting, check };
}

test('the domain types list every key of the real objects', () => {
  // Defaults (with a top panel), battens (the batten part) and no flat ceiling (no top panel).
  for (const config of [
    dimensions(),
    dimensions(['drawers.battens', true]),
    dimensions(['ceiling.flatDepth', 0], ['layout.lowerCompartmentHeight', 200]),
  ]) {
    const { settings, model, nesting, check } = build(config);
    const { cabinet } = model;
    assertKnownKeys([settings], SETTINGS_KEYS, 'Settings');
    assertKnownKeys([model], MODEL_KEYS, 'Model');
    assertKnownKeys([cabinet], CABINET_KEYS, 'Cabinet');
    assertKnownKeys([cabinet.lowerDrawer, cabinet.upperDrawer], DRAWER_KEYS, 'Drawer');
    assertKnownKeys(model.parts, PART_KEYS, 'Part');
    assertKnownKeys([check], CHECK_KEYS, 'CheckMeasurements');
    assertKnownKeys(nesting.allSheets, SHEET_ENTRY_KEYS, 'SheetEntry');
    const layouts = nesting.allSheets.map((entry) => entry.layout);
    assertKnownKeys(layouts, SHEET_LAYOUT_KEYS, 'SheetLayout');
    assertKnownKeys(
      layouts.flatMap((layout) => layout.placed),
      PLACED_KEYS,
      'PlacedItem',
    );
    assertKnownKeys(
      layouts.flatMap((layout) => layout.cuts),
      CUT_KEYS,
      'Cut',
    );
  }
});
