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
  // Side, inner front and back panel and battens are 18 mm; bottom and overlay front panel are 9 mm.
  const w = (k, d) =>
    (2 * A('drawerSide' + k) +
      A('drawerFront' + k) +
      A('drawerBack' + k) +
      d.batt.length * (d.batt.length ? A('batten') : 0)) *
      kg18 +
    (A('drawerBottom' + k) + A('frontPanel' + k)) * kg9;
  const wLow = w('Lower', cabinet.low);
  const wUp = w('Upper', cabinet.up);
  return { wLow, wUp };
}

module.exports = { weights };
