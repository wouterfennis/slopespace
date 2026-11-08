'use strict';
// Fixed design choices (mm unless stated otherwise). Dimensions chosen by the user are in dimensions.json.

const THICKNESS = 18; // thickness of the "thick" plywood
const THICKNESS_9 = 9; // thickness of the "thin" plywood (back panel, drawer bottoms)

const SIDE_CLEARANCE = 2; // clearance per side between cabinet and installation space
const HEIGHT_CLEARANCE = 2; // total clearance in height (1 mm below, 1 mm above)
const BACK_PANEL_CLEARANCE = 3; // the back panel sits this far below the ceiling
const GAP = 3; // gap between the two drawer fronts

const SLIDE_HEIGHT = 45; // height of a ball-bearing slide
const DRAWER_CLEARANCE_BOTTOM = 10; // underside of the drawer above the cabinet base / the divider
const DRAWER_CLEARANCE_TOP = 21; // assumption from the original design
const DRAWER_HEIGHT_LOSS = DRAWER_CLEARANCE_BOTTOM + DRAWER_CLEARANCE_TOP; // the drawer box is this much lower than the compartment
const DRAWER_SIDE_CLEARANCE = 10; // clearance between drawer side and the sloped back panel

const HANDLE_SPACING = 160; // centre-to-centre distance of the handle bar
const SCREW_PITCH = 150; // approximate distance between screws along an edge

const DENSITY = 680; // kg/m³ plywood
const ASSUMED_CONTENTS_KG = [10, 20]; // assumed weight of clothes in a drawer (low, high)

module.exports = {
  THICKNESS,
  THICKNESS_9,
  SIDE_CLEARANCE,
  HEIGHT_CLEARANCE,
  BACK_PANEL_CLEARANCE,
  GAP,
  SLIDE_HEIGHT,
  DRAWER_CLEARANCE_BOTTOM,
  DRAWER_CLEARANCE_TOP,
  DRAWER_HEIGHT_LOSS,
  DRAWER_SIDE_CLEARANCE,
  HANDLE_SPACING,
  SCREW_PITCH,
  DENSITY,
  ASSUMED_CONTENTS_KG,
};
