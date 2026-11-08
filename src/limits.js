'use strict';
// Smallest and largest values the form fields can take, derived from the same constants and geometry as model.js.
// Used by the website to show the limits; model.js stays the authority (it still validates everything).
const {
  THICKNESS,
  HEIGHT_CLEARANCE,
  FRONT_THICKNESS,
  BACK_PANEL_CLEARANCE,
  SLIDE_HEIGHT,
  DRAWER_HEIGHT_LOSS,
} = require('./constants');

// Does a cabinet with a top panel get side walls that do not end in front of the front edge?
// Same expressions as model.js (yi at the top of the cabinet, 1 mm below the top of the installation space).
function topFits(flatDepth, installation) {
  const slope = (installation.depth - flatDepth) / installation.height;
  const phk = Math.round(9 * Math.hypot(1, slope));
  const topDepth = flatDepth - FRONT_THICKNESS + (HEIGHT_CLEARANCE / 2) * slope - BACK_PANEL_CLEARANCE - phk;
  return topDepth >= 0;
}

// Smallest whole flatDepth (mm) for which a top panel fits; 0 itself is always allowed (no flat ceiling, no top).
function minFlatDepth(installation) {
  for (let flat = 1; flat < installation.depth; flat++) if (topFits(flat, installation)) return flat;
  return installation.depth;
}

// Lowest inner height of a compartment: the drawer front must be at least as high as the slide.
const MIN_COMPARTMENT = SLIDE_HEIGHT + DRAWER_HEIGHT_LOSS;

// Highest lowerCompartmentHeight that still leaves the upper compartment MIN_COMPARTMENT.
// Without a flat ceiling (flatDepth 0) there is no top panel and the cabinet stops where the back panel reaches the front.
function maxLowerCompartment(installation, flatDepth) {
  const maxHeight = installation.height - HEIGHT_CLEARANCE;
  if (flatDepth > 0) return maxHeight - 3 * THICKNESS - MIN_COMPARTMENT;
  const slope = installation.depth / installation.height;
  const phk = Math.round(9 * Math.hypot(1, slope));
  const apex = Math.floor(
    installation.height - HEIGHT_CLEARANCE / 2 - (BACK_PANEL_CLEARANCE + phk + FRONT_THICKNESS) / slope,
  );
  return Math.min(maxHeight, apex) - 2 * THICKNESS - MIN_COMPARTMENT;
}

module.exports = { minFlatDepth, topFits, MIN_COMPARTMENT, maxLowerCompartment };
