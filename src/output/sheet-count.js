'use strict';
const { THICKNESS, THICKNESS_9 } = require('../constants');

// "1 sheet of 18 mm" / "2 sheets of 18 mm" (singular or plural, per language).
const sheetCount = (t, count, thickness) => t.plural(count, 'sheets.one', 'sheets.other', { thickness });

// Both sheet counts of a layout as text parameters: { thickSheets, thinSheets }.
const sheetCountParams = (t, nesting) => ({
  thickSheets: sheetCount(t, nesting.sheets18.length, THICKNESS),
  thinSheets: sheetCount(t, nesting.sheets9.length, THICKNESS_9),
});

module.exports = { sheetCount, sheetCountParams };
