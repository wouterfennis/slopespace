'use strict';
const { DICHTHEID } = require('../constanten');
const { area } = require('../util');

// Gewicht (kg) van een lege onderste en bovenste lade, inclusief voorpaneel en verstijvingslatten.
function gewichten({ kast, onderdeel }) {
  const kg18 = (DICHTHEID * 18) / 1000,
    kg9 = (DICHTHEID * 9) / 1000; // kg per m²
  const A = (id) => {
    const p = onderdeel(id);
    return (p.poly ? area(p.poly) : p.L * p.W) / 1e6;
  };
  const wLow =
    (2 * A('ladezijdeOnder') +
      A('ladevoorOnder') +
      A('ladeachterOnder') +
      kast.low.batt.length * A('lat') +
      A('voorpaneelOnder')) *
      kg18 +
    A('ladebodemOnder') * kg9;
  const wUp =
    (2 * A('ladezijdeBoven') +
      A('ladevoorBoven') +
      A('ladeachterBoven') +
      kast.up.batt.length * A('lat') +
      A('voorpaneelBoven')) *
      kg18 +
    A('ladebodemBoven') * kg9;
  return { wLow, wUp };
}

module.exports = { gewichten };
