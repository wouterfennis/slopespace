import { THICKNESS, THICKNESS_9 } from '../constants.ts';
import type { Nesting, Translator } from '../types.ts';

// "1 sheet of 18 mm" / "2 sheets of 18 mm" (singular or plural, per language).
const sheetCount = (t: Translator, count: number, thickness: number) =>
  t.plural(count, 'sheets.one', 'sheets.other', { thickness });

// Both sheet counts of a layout as text parameters: { thickSheets, thinSheets }.
const sheetCountParams = (t: Translator, nesting: Pick<Nesting, 'sheets18' | 'sheets9'>) => ({
  thickSheets: sheetCount(t, nesting.sheets18.length, THICKNESS),
  thinSheets: sheetCount(t, nesting.sheets9.length, THICKNESS_9),
});

export { sheetCount, sheetCountParams };
