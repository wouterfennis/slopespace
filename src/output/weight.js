'use strict';
const { DENSITY, PLYWOOD_TYPES, SLIDE_MIN_LOAD_KG, THICKNESS, THICKNESS_9, FRONT_THICKNESS } = require('../constants');
const { area } = require('../util');

// Weight (kg) per m² of plywood with the given density (kg/m³) and thickness (mm).
const kilogramsPerSquareMetre = (density, thickness) => (density * thickness) / 1000;

// Weight (kg) of an empty lower and upper drawer, including front panel and stiffening battens (if any), for plywood
// of the given density (kg/m³; default the density the book calculates with).
function weights({ cabinet, part }, density = DENSITY) {
  const perSquareMetre = (thickness) => kilogramsPerSquareMetre(density, thickness);
  const squareMetres = (id) => {
    const shown = part(id);
    return (shown.outline ? area(shown.outline) : shown.length * shown.width) / 1e6;
  };
  // Side, drawer front and back panel and battens are 18 mm; the bottom is 9 mm; the front panel FRONT_THICKNESS.
  const drawerWeight = (suffix, drawer) =>
    (2 * squareMetres('drawerSide' + suffix) +
      squareMetres('drawerFront' + suffix) +
      squareMetres('drawerBack' + suffix) +
      (drawer.battenPositions.length ? drawer.battenPositions.length * squareMetres('batten') : 0)) *
      perSquareMetre(THICKNESS) +
    squareMetres('drawerBottom' + suffix) * perSquareMetre(THICKNESS_9) +
    squareMetres('frontPanel' + suffix) * perSquareMetre(FRONT_THICKNESS);
  return {
    lowerDrawerWeight: drawerWeight('Lower', cabinet.lowerDrawer),
    upperDrawerWeight: drawerWeight('Upper', cabinet.upperDrawer),
  };
}

// Weight table per plywood type: weight per m² and per sheet for each thickness used, the empty drawers and the load
// that is left for the contents with slides of SLIDE_MIN_LOAD_KG per pair (negative = the empty drawer is too heavy).
function weightTable(model, { sheetLength, sheetWidth }) {
  const thicknesses = [...new Set([THICKNESS_9, FRONT_THICKNESS, THICKNESS])].sort((a, b) => a - b);
  const sheetSquareMetres = (sheetLength * sheetWidth) / 1e6;
  return {
    thicknesses,
    slideLoad: SLIDE_MIN_LOAD_KG,
    rows: PLYWOOD_TYPES.map(({ key, density }) => {
      const { lowerDrawerWeight, upperDrawerWeight } = weights(model, density);
      return {
        key,
        density,
        perSquareMetre: thicknesses.map((thickness) => kilogramsPerSquareMetre(density, thickness)),
        perSheet: thicknesses.map((thickness) => kilogramsPerSquareMetre(density, thickness) * sheetSquareMetres),
        lowerDrawerWeight,
        upperDrawerWeight,
        lowerRemaining: SLIDE_MIN_LOAD_KG - lowerDrawerWeight,
        upperRemaining: SLIDE_MIN_LOAD_KG - upperDrawerWeight,
      };
    }),
  };
}

module.exports = { weights, weightTable };
