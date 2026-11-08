'use strict';
const { HANDLE_SPACING, SCREW_PITCH } = require('../constants');

// Hardware and material: [[header], [item, quantity, remark], ...]
function makePartsList({ cfg, model, nesting }) {
  const { SHEET_LENGTH, SHEET_WIDTH } = cfg;
  const { cabinet, boxFrontU, rowsAt, jointZ, crow, backLen, part } = model;
  const n18 = nesting.sheets18.length,
    n9 = nesting.sheets9.length;
  const cornerScr = (d) => 2 * crow(d.Hf).length + 2 * crow(d.hb).length;
  const scr = {
    carcass: 2 * jointZ.reduce((a, z) => a + rowsAt(z).length, 0),
    corner: cornerScr(cabinet.low) + cornerScr(cabinet.up),
  };
  const pitchN = (len) => Math.round(len / SCREW_PITCH);
  const scr4x30 = 2 * (3 * pitchN(part('backPanel').L) + pitchN(backLen)) + 2 * boxFrontU.length;
  const bottomScr = [cabinet.low, cabinet.up].reduce(
    (a, d) => a + 2 * pitchN(cabinet.boxW) + 2 * pitchN(d.D) + 8 * d.batt.length,
    0,
  );
  return [
    ['Artikel', 'Aantal', 'Opmerking'],
    ['Multiplex 18 mm, ' + SHEET_LENGTH + ' × ' + SHEET_WIDTH, n18, 'zie plaatindeling'],
    ['Multiplex 9 mm, ' + SHEET_LENGTH + ' × ' + SHEET_WIDTH, n9, 'achterwand en ladebodems'],
    [
      'Kogelgeleiders 45 mm breed, vol uittrekbaar, lengte ' + cabinet.low.D + ' mm',
      '1 paar (2 stuks)',
      'onderste lade; ≥ 60 kg per paar',
    ],
    [
      'Kogelgeleiders 45 mm breed, vol uittrekbaar, lengte ' + cabinet.up.D + ' mm',
      '1 paar (2 stuks)',
      'bovenste lade; ≥ 60 kg per paar',
    ],
    ['Greepstang, ' + HANDLE_SPACING + ' mm hartafstand (M4)', 4, '2 per lade'],
    ['Bouten M4 × 45 voor greepstang', 8, 'met ringetjes'],
    ['Schroeven 5×60 verzonken (kasthoeken)', scr.carcass + 5, scr.carcass + ' nodig + reserve'],
    ['Schroeven 4,5×50 verzonken (ladehoeken)', scr.corner + 6, scr.corner + ' nodig + reserve'],
    ['Schroeven 4×30 verzonken (achterwand + voorpanelen)', scr4x30 + 10, scr4x30 + ' nodig + reserve'],
    ['Schroeven 4×25 verzonken (ladebodems en latten)', bottomScr + 10, bottomScr + ' nodig + reserve'],
    ['Montageschroeven geleiders', 'zie verpakking', 'meestal bijgeleverd'],
    ['Houtlijm (PVA)', '1 fles', 'voor latten en hoeken'],
    ['Afstandsblokken (afval)', 2, 'hoogte ' + cabinet.compLow + ' en ' + cabinet.compUp + ' mm'],
  ];
}

module.exports = { makePartsList };
