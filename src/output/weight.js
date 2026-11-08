'use strict';
const { DENSITY } = require('../constants');
const { area } = require('../util');

// Weight (kg) of an empty lower and upper drawer, including front panel and stiffening battens (if any).
function weights({ cabinet, part }) {
  const kg18 = (DENSITY * 18) / 1000,
    kg9 = (DENSITY * 9) / 1000; // kg per m²
  const A = (id) => {
    const p = part(id);
    return (p.poly ? area(p.poly) : p.L * p.W) / 1e6;
  };
  const wLow =
    (2 * A('drawerSideLower') +
      A('drawerFrontLower') +
      A('drawerBackLower') +
      cabinet.low.batt.length * (cabinet.low.batt.length ? A('batten') : 0) +
      A('frontPanelLower')) *
      kg18 +
    A('drawerBottomLower') * kg9;
  const wUp =
    (2 * A('drawerSideUpper') +
      A('drawerFrontUpper') +
      A('drawerBackUpper') +
      cabinet.up.batt.length * (cabinet.up.batt.length ? A('batten') : 0) +
      A('frontPanelUpper')) *
      kg18 +
    A('drawerBottomUpper') * kg9;
  return { wLow, wUp };
}

module.exports = { weights };
