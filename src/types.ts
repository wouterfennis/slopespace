// Domain types: the shapes the generator works with, from dimensions.json to the sheet layout. Types only: Node
// strips this file to nothing. All lengths are in mm, angles in degrees.
//
// Coordinates (see model/geometry.ts): x along the width, y = depth from the front of the cabinet, z = height from
// the bottom of the cabinet. On the sheet layout: x along the sheet length, y across the width, from the top left.
import type en from './i18n/en.ts';
import type { Svg } from './svg.ts';

// ================= geometry primitives =================
/** A 2D point [x, y]; what x and y mean depends on the outline (see the field that holds it). */
export type Point = [number, number];
/** A closed outline: the last point connects to the first. */
export type Polygon = Point[];
/** A straight edge or cut: [start, end]. */
export type Edge = [Point, Point];

// ================= input =================
/** dimensions.json after `validate`: every number is finite and in range, optional sections are objects. */
export interface Dimensions {
  installation: Installation;
  ceiling: { flatDepth: number }; // 0 = no flat ceiling: the roof slopes all the way to the front
  layout: { lowerCompartmentHeight: number };
  slides: { lengthLower: number; lengthUpper: number; clearance: number };
  sheet: { length: number; width: number; kerf: number };
  project?: { date?: string }; // YYYY-MM-DD
  drawers?: { battens?: boolean };
}

/** The installation space under the roof. */
export interface Installation {
  width: number;
  height: number;
  depth: number;
}

/** The validated input in the form the rest of the code uses (`makeSettings`). */
export interface Settings {
  config: Dimensions;
  installation: Installation;
  flatDepth: number;
  slideLengthLower: number;
  slideLengthUpper: number;
  slideClearance: number;
  sheetLength: number;
  sheetWidth: number;
  kerf: number;
  battens: boolean;
  date: string; // YYYY-MM-DD: project.date, or today
}

// ================= translation =================
export type Locale = 'en' | 'nl';
/** A key of the text catalogues; nl.ts has the same keys (tsc and a test check this). */
export type MessageKey = keyof typeof en;
/** Named parameters of a text: '{name}' in the catalogue. */
export type MessageParams = Record<string, string | number>;

/** `createTranslator(locale)`: t(key, params) plus number formatting for that language. */
export interface Translator {
  (key: MessageKey, params?: MessageParams): string;
  /** The singular key for exactly 1, otherwise the plural key; the count is passed as {count}. */
  plural(count: number, singularKey: MessageKey, pluralKey: MessageKey, params?: MessageParams): string;
  /** At most 1 decimal, with the decimal separator of the language. */
  formatNumber(value: number): string;
  locale: Locale;
}

// ================= model: geometry =================
/** Edges of the installation space in cabinet coordinates. */
export interface Space {
  left: number;
  right: number;
  floor: number;
  ceiling: number;
  depthAtFloor: number;
  depthAtCeiling: number;
}

/** The installation space, the sloped roof and the sloped back panel (`makeGeometry`). */
export interface Geometry {
  slope: number; // depth per mm of height of the sloped roof
  roofAngle: number;
  bevelAngle: number; // saw blade tilt for the bevelled back edges (base and top)
  space: Space;
  backPanelHorizontalThickness: number;
  ceilingDepthAt(z: number): number;
  backPanelOuterAt(z: number): number;
  backPanelInnerAt(z: number): number;
  /** Highest point a drawer side may reach at the given depth. */
  highestDrawerSideAt(depth: number): number;
  hasTop: boolean;
  cabinetHeight: number;
}

// ================= model: cabinet =================
export type DrawerPosition = 'lower' | 'upper';

export interface Drawer {
  position: DrawerPosition;
  depth: number; // = slide length = depth of the drawer box
  bottom: number; // underside of the box = underside of the slide
  compartment: number;
  height: number;
  slideTop: number;
  backHeight: number;
  /** The roof cuts off the top back corner of the sides. */
  isSloped: boolean;
  /** Depth where the top edge of the side starts to follow the roof down. */
  slopeStart: number;
  /** Depths of the stiffening battens under the bottom; empty without battens. */
  battenPositions: number[];
}

/** A front panel of the cabinet, in cabinet height coordinates. */
export interface FrontPanel {
  bottom: number;
  height: number;
}

/** Derived dimensions of the cabinet, the two drawers and the front panels (`buildCabinet`). */
export interface Cabinet {
  width: number;
  height: number;
  innerWidth: number;
  boxWidth: number;
  boxInnerWidth: number;
  slideClearance: number;
  lowerCompartment: number;
  upperCompartment: number;
  /** There is no divider: the lower compartment ends and the upper one starts here. */
  drawerBoundary: number;
  lowerDrawer: Drawer;
  upperDrawer: Drawer;
  lowerFrontPanel: FrontPanel;
  upperFrontPanel: FrontPanel;
  handleCentres: number[];
  /** Longest slide for which the back of a drawer with its bottom at drawerBottom is still high enough. */
  maxSlideLength(drawerBottom: number): number;
}

// ================= model: parts =================
export type PartId =
  | 'sideWall'
  | 'top'
  | 'base'
  | 'frontPanelLower'
  | 'frontPanelUpper'
  | 'backPanel'
  | 'drawerSideLower'
  | 'drawerFrontLower'
  | 'drawerBackLower'
  | 'drawerSideUpper'
  | 'drawerFrontUpper'
  | 'drawerBackUpper'
  | 'drawerBottomLower'
  | 'drawerBottomUpper'
  | 'batten';

/** 'length': grain along the length of the sheet, may not be rotated. 'free': may be rotated on the sheet. */
export type Grain = 'length' | 'free';

/** A part to cut (`buildParts`). */
export interface Part {
  id: PartId;
  /** Sequence number on drawings and lists; follows the order of the parts. */
  number: number;
  name: string;
  quantity: number;
  length: number;
  width: number;
  thickness: number;
  material: string;
  note: string;
  grain: Grain;
  /** Shape when the part is not a rectangle: (depth, distance from the top edge). */
  outline?: Polygon;
  /** Two pieces from one rectangle: the saw line is the outline edge from point [0] to point [1]. */
  pairEdge?: [number, number];
}

// ================= model =================
/** Everything derived from the settings (`buildModel`). */
export interface Model {
  /** The installation space, the sloped roof and the sloped back panel. */
  geometry: Geometry;
  hasBattens: boolean;
  cabinet: Cabinet;
  /** Screw positions along the drawer front, into the front panel. */
  frontPanelScrews: number[];
  /** Heights (middle of the panel) of the cabinet joints: base and, if any, top. */
  jointHeights: number[];
  /** Screws of the cabinet joint at a height, measured from the front. */
  jointScrewsAt(height: number): number[];
  /** Drawer corner screws through the side into a panel of the given height. */
  cornerScrewPositions(panelHeight: number): number[];
  /** Side of a drawer as (depth, height above the underside of the box). */
  drawerSideProfile(drawer: Drawer): Polygon;
  /** Side wall of the cabinet as (depth, distance from the top edge). */
  sideWallOutline: Polygon;
  /** Side wall as (depth, height above the bottom of the cabinet). */
  sideWallProfile: Polygon;
  backPanelLength: number;
  parts: Part[];
  /** The part with this id; throws for an unknown id (a programming error). */
  part(id: PartId): Part;
  numberOf(id: PartId): number;
}

// ================= check measurements =================
/** A height to measure in the room before sawing (`checkMeasurements`). */
export interface HeightCheck {
  number: number;
  depth: number; // from the front of the opening
  expected: number; // what the room should measure according to dimensions.json
  minimum: number; // what the cabinet needs at least
  expectedRaw: number;
  minimumRaw: number;
}

export interface WidthCheck {
  number: number;
  depth: number;
  height: number;
  expected: number;
  minimum: number;
}

export interface CheckMeasurements {
  heights: HeightCheck[];
  floorDepth: { expected: number; minimum: number };
  widths: WidthCheck[];
  /** Smallest room between the sloped roof and the cabinet; null when no measuring point is under the slope. */
  smallestMargin: number | null;
  cabinetFloorDepth: number;
  cabinetTopDepth: number;
  roofHeightAt(depth: number): number;
  cabinetHeightAt(depth: number): number;
}

// ================= sheet layout =================
/** The sheet the parts are cut from. */
export interface SheetSize {
  length: number;
  width: number;
  kerf: number;
}

/** A piece to place: one part, or a pair of shaped parts in one rectangle (`makeItems`). */
export interface Item {
  number: number;
  name: string;
  width: number; // along the sheet length
  height: number; // across the sheet width
  fixedGrain: boolean;
  area: number;
  /** For a pair: both outlines inside the rectangle. */
  shapes?: [Polygon, Polygon];
}

export interface PlacedItem extends Item {
  x: number;
  y: number;
  placedWidth: number;
  placedHeight: number;
  rotated: boolean;
}

/** A guillotine saw cut. Direction 'x': at x = position from y = from to to; 'y' the other way round. */
export interface Cut {
  direction: 'x' | 'y';
  position: number;
  from: number;
  to: number;
  /** Nesting level: 0 = through the whole sheet; cuts are made in order of depth. */
  depth: number;
}

export interface FreeRectangle {
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
}

/** One sheet after packing (`pack`). */
export interface SheetLayout {
  freeRectangles: FreeRectangle[];
  placed: PlacedItem[];
  cuts: Cut[];
  /** Name of the placement order that won. */
  order: string;
}

export interface SheetEntry {
  layout: SheetLayout;
  material: string; // e.g. '18 mm'
  percent: number; // share of the sheet that is used
}

/** Result of `makeSheetLayout`. */
export interface Nesting {
  sheets18: SheetLayout[];
  sheets9: SheetLayout[];
  allSheets: SheetEntry[];
}

// ================= drawing sheets =================
export interface Page {
  title: string;
  scale: string; // e.g. '1:5'
  draw(svg: Svg): void;
}

/** Registers a page; returns its page number. */
export type AddPage = (title: string, scale: string, draw: (svg: Svg) => void) => number;

/** What every drawing sheet module receives. */
export interface PageContext {
  settings: Settings;
  model: Model;
  addPage: AddPage;
  t: Translator;
}
