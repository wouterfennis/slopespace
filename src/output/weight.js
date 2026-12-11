'use strict';
const { DENSITY, THICKNESS, THICKNESS_9, FRONT_THICKNESS } = require('../constants');
const { area } = require('../util');

// Weight (kg) of an empty lower and upper drawer, including front panel and stiffening battens (if any).
function weights({ cabinet, part }) {
  const kilogramsPerSquareMetre = (thickness) => (DENSITY * thickness) / 1000;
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
      kilogramsPerSquareMetre(THICKNESS) +
    squareMetres('drawerBottom' + suffix) * kilogramsPerSquareMetre(THICKNESS_9) +
    squareMetres('frontPanel' + suffix) * kilogramsPerSquareMetre(FRONT_THICKNESS);
  return {
    lowerDrawerWeight: drawerWeight('Lower', cabinet.lowerDrawer),
    upperDrawerWeight: drawerWeight('Upper', cabinet.upperDrawer),
  };
}

module.exports = { weights };
