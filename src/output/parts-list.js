'use strict';
const { HANDLE_SPACING, SCREW_PITCH, THICKNESS, FRONT_THICKNESS } = require('../constants');

// Hardware and material: [[header], [item, quantity, remark], ...]
function makePartsList({ cfg, model, nesting, t }) {
  const { SHEET_LENGTH, SHEET_WIDTH } = cfg;
  const { cabinet, boxFrontU, rowsAt, jointZ, crow, backLen, part, hasBattens } = model;
  const n18 = nesting.sheets18.length,
    n9 = nesting.sheets9.length;
  const cornerScr = (d) => 2 * crow(d.Hf).length + 2 * crow(d.hb).length;
  const scr = {
    carcass: 2 * jointZ.reduce((a, z) => a + rowsAt(z).length, 0),
    corner: cornerScr(cabinet.low) + cornerScr(cabinet.up),
  };
  const pitchN = (len) => Math.round(len / SCREW_PITCH);
  const scr4x30 = 2 * (3 * pitchN(part('backPanel').L) + pitchN(backLen));
  const frontScr = 2 * boxFrontU.length; // front panels: from the inside through the 18 mm drawer front
  const bottomScr = frontScr + [cabinet.low, cabinet.up].reduce((a, d) => a + 8 * d.batt.length, 0); // + battens
  return [
    [t('partsList.col.item'), t('csv.col.quantity'), t('csv.col.remark')],
    [t('partsList.plywood18', { sheetLength: SHEET_LENGTH, sheetWidth: SHEET_WIDTH }), n18, t('partsList.seeLayout')],
    [
      t('partsList.plywood9', { sheetLength: SHEET_LENGTH, sheetWidth: SHEET_WIDTH }),
      n9,
      t('partsList.backAndBottoms'),
    ],
    [t('partsList.slides', { length: cabinet.low.D }), t('partsList.onePair'), t('partsList.slidesLowerNote')],
    [t('partsList.slides', { length: cabinet.up.D }), t('partsList.onePair'), t('partsList.slidesUpperNote')],
    [t('partsList.handle', { spacing: HANDLE_SPACING }), 4, t('partsList.perDrawer')],
    [
      t('partsList.bolts', { length: Math.ceil((FRONT_THICKNESS + THICKNESS + 9) / 5) * 5 }),
      8,
      t('partsList.withWashers'),
    ],
    [t('partsList.screwsCabinet'), scr.carcass + 5, t('partsList.needPlusSpare', { needed: scr.carcass })],
    [t('partsList.screwsCorners'), scr.corner + 6, t('partsList.needPlusSpare', { needed: scr.corner })],
    [t('partsList.screws430'), scr4x30 + 10, t('partsList.needPlusSpare', { needed: scr4x30 })],
    [
      t(hasBattens ? 'partsList.screws425Battens' : 'partsList.screws425'),
      bottomScr + 10,
      t('partsList.needPlusSpare', { needed: bottomScr }),
    ],
    [t('partsList.mountingScrews'), t('partsList.seePackaging'), t('partsList.usuallySupplied')],
    [t('partsList.glue'), t('partsList.oneBottle'), t(hasBattens ? 'partsList.forBattens' : 'partsList.forCorners')],
    [
      t('partsList.spacers'),
      2,
      t('partsList.spacerHeights', { lowerCompartment: cabinet.compLow, upperCompartment: cabinet.compUp }),
    ],
  ];
}

module.exports = { makePartsList };
