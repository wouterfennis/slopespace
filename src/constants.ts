// Fixed design choices (mm unless stated otherwise). Dimensions chosen by the user are in dimensions.json.
import type { MessageKey } from './types.ts';

const THICKNESS = 18; // thickness of the "thick" plywood
const THICKNESS_9 = 9; // thickness of the "thin" plywood (back panel, drawer bottoms)

const SIDE_CLEARANCE = 2; // clearance per side between cabinet and installation space
const HEIGHT_CLEARANCE = 2; // total clearance in height (1 mm below, 1 mm above)
// Overlay drawer front panels (in front of the cabinet, glued and screwed onto the 18 mm front of the drawer box).
const FRONT_THICKNESS = THICKNESS_9;
const BACK_PANEL_CLEARANCE = 3; // the back panel sits this far below the ceiling
const GAP = 3; // gap between the two drawer fronts

const SLIDE_HEIGHT = 45; // height of a ball-bearing slide
const DRAWER_CLEARANCE_BOTTOM = 10; // underside of the drawer above the cabinet base / the boundary between the drawers
const DRAWER_CLEARANCE_TOP = 21; // assumption from the original design
const DRAWER_HEIGHT_LOSS = DRAWER_CLEARANCE_BOTTOM + DRAWER_CLEARANCE_TOP; // the drawer box is this much lower than the compartment
// Lowest inner height of a compartment: the drawer box must be at least as high as the slide.
const MIN_COMPARTMENT = SLIDE_HEIGHT + DRAWER_HEIGHT_LOSS;
// Drawer bottom: 9 mm, in a groove on the inside of the two sides, the front panel and the back panel (all 18 mm).
// The groove is THICKNESS_9 wide.
const GROOVE_DEPTH = 8; // depth of the groove into the 18 mm panel (leaves 10 mm of wood)
const GROOVE_OFFSET = 8; // wood left below the groove, measured from the lower edge of the side / front panel
const BOTTOM_RISE = GROOVE_OFFSET + THICKNESS_9; // top of the drawer bottom above the lower edge of the panels
const DRAWER_SIDE_CLEARANCE = 10; // clearance between drawer side and the sloped back panel
// Drawer heights (back panel) and the back panel length are rounded down / up to a multiple of this.
const DIMENSION_STEP = 5;

// Optional stiffening battens under the drawer bottom (drawers.battens).
const BATTEN_HEIGHT = 40; // standing on edge
const BATTEN_TWO_FROM_DEPTH = 500; // drawers deeper than this get two battens instead of one
const SCREWS_PER_BATTEN = 8; // screwed from below through the drawer bottom

const HANDLE_SPACING = 160; // centre-to-centre distance of the handle bar
const HANDLE_LENGTH = 180; // overall length of the handle bar (drawn only)
const HANDLES_PER_DRAWER = 2;
const BOLTS_PER_HANDLE = 2;
const BOLT_EXTRA_LENGTH = 9; // the handle bolt sticks out this far beyond front panel and drawer front (for the nut)

const SCREW_PITCH = 150; // approximate distance between screws along an edge
// Screws from inside the drawer box through the 18 mm drawer front into the front panel.
const FRONT_PANEL_SCREWS = 8;
const FRONT_PANEL_SCREW_MAX_PITCH = 185;
const FRONT_PANEL_SCREW_END_MARGIN = 100; // at least this far from both ends of the drawer front
// Cabinet joints: screws from the side wall into the end grain of base and top, spread over the depth.
const JOINT_SCREW_ROWS: [fromDepth: number, count: number, margin: number][] = [
  // [from this panel depth (mm), number of screws, distance of the outer screws from front and back]
  [600, 5, 50],
  [300, 3, 50],
  [0, 2, 12],
];
// Drawer corners: screws through the drawer side into the drawer front and back panel.
const CORNER_SCREW_EDGE = 25; // distance of the outer screws from the top and bottom edge
const CORNER_SCREW_PITCH = 90;
const CORNER_SCREW_SMALL_PANEL = 70; // panels up to this height get 2 screws at 1/4 and 3/4 of the height
// Screws (diameter × length) and their holes (mm). pilotHole: drilled into the end grain of the other panel;
// clearanceHole: through the panel the screw head is on (countersunk).
const SCREWS = {
  cabinet: { diameter: 5, length: 60, pilotHole: 3.5, pilotDepth: 40, clearanceHole: 5.5 }, // side wall into base and top
  drawerCorner: { diameter: 4.5, length: 50, pilotHole: 3, pilotDepth: 30, clearanceHole: 4.5 }, // drawer side into front/back
  backPanel: { diameter: 4, length: 30, pilotHole: 3 }, // back panel onto the cabinet edges
  frontPanel: { diameter: 4, length: 25, clearanceHole: 4 }, // through the drawer front into the front panel; also battens
};
const HANDLE_BOLT = { thread: 4, hole: 4.5 }; // M4 bolts for the handle bars, through front panel and drawer front
// Load capacity per pair of slides to buy. 45 kg per pair is the usual rating of 45 mm high ball-bearing slides sold in
// the Netherlands (Topslide 757, Hettich KA 5632, SO-TECH KV1-45; checked 2026-12); stronger slides are taller.
const SLIDE_MIN_LOAD_KG = 45;
const SQUARENESS_TOLERANCE = 1; // largest allowed difference between the diagonals of the cabinet front
// Spare screws added to the counts in the parts list.
const SPARE_SCREWS = { cabinet: 5, corners: 6, backPanel: 10, frontPanels: 10 };

// Check measurements in the installation space (sheet "check measurements").
const CHECK_STEP = 100; // distance between the height measuring points along the depth (or a multiple of it)
const CHECK_MAX_STATIONS = 10; // at most this many height measuring points

// Plywood types for the weight table, density in kg/m³ (guide values from manufacturer and shop data, 2026-12):
// birch: Metsä Wood and WISA datasheets (9 mm 6.1, 18 mm 12.2 kg/m²); okoume: 18 mm board 1250 × 610 of 6.9 kg;
// poplar: 18 mm sheet 2440 × 1220 of 24.9 kg; falcata (lightweight): 9 and 18 mm sheets 2440 × 1220 of 10.7 and 21.4 kg;
// softwood: spruce from the Metsä Wood and WISA datasheets (460); pine 18 mm sheets 2440 × 1220 of 22.5 to 29.1 kg (500).
const PLYWOOD_TYPES: { key: MessageKey; density: number }[] = [
  // key = translation key of the name
  { key: 'plywood.birch', density: 680 },
  { key: 'plywood.okoume', density: 500 },
  { key: 'plywood.pine', density: 500 },
  { key: 'plywood.poplar', density: 470 },
  { key: 'plywood.spruce', density: 460 },
  { key: 'plywood.falcata', density: 400 },
];
const DENSITY = PLYWOOD_TYPES[0].density; // kg/m³ plywood the book calculates with (birch)
const ASSUMED_CONTENTS_KG: [low: number, high: number] = [10, 20]; // assumed weight of clothes in a drawer (low, high)

export {
  THICKNESS,
  THICKNESS_9,
  FRONT_THICKNESS,
  SIDE_CLEARANCE,
  HEIGHT_CLEARANCE,
  BACK_PANEL_CLEARANCE,
  GAP,
  SLIDE_HEIGHT,
  DRAWER_CLEARANCE_BOTTOM,
  DRAWER_CLEARANCE_TOP,
  DRAWER_HEIGHT_LOSS,
  MIN_COMPARTMENT,
  GROOVE_DEPTH,
  GROOVE_OFFSET,
  BOTTOM_RISE,
  DRAWER_SIDE_CLEARANCE,
  DIMENSION_STEP,
  BATTEN_HEIGHT,
  BATTEN_TWO_FROM_DEPTH,
  SCREWS_PER_BATTEN,
  HANDLE_SPACING,
  HANDLE_LENGTH,
  HANDLES_PER_DRAWER,
  BOLTS_PER_HANDLE,
  BOLT_EXTRA_LENGTH,
  SCREW_PITCH,
  FRONT_PANEL_SCREWS,
  FRONT_PANEL_SCREW_MAX_PITCH,
  FRONT_PANEL_SCREW_END_MARGIN,
  JOINT_SCREW_ROWS,
  CORNER_SCREW_EDGE,
  CORNER_SCREW_PITCH,
  CORNER_SCREW_SMALL_PANEL,
  SCREWS,
  HANDLE_BOLT,
  SLIDE_MIN_LOAD_KG,
  SQUARENESS_TOLERANCE,
  SPARE_SCREWS,
  CHECK_STEP,
  CHECK_MAX_STATIONS,
  DENSITY,
  PLYWOOD_TYPES,
  ASSUMED_CONTENTS_KG,
};
