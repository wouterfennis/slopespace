import { DENSITY, PLYWOOD_TYPES, SLIDE_MIN_LOAD_KG, THICKNESS, THICKNESS_9, FRONT_THICKNESS } from '../constants.ts';
import { area } from '../util.ts';
import type { Drawer, MessageKey, Model, PartId, Settings } from '../types.ts';

/** Weight (kg) of the empty drawers, including front panel and battens. */
interface DrawerWeights {
  lowerDrawerWeight: number;
  upperDrawerWeight: number;
}
/** One plywood type in the weight table (kg, kg/m², kg/m³). */
interface WeightRow extends DrawerWeights {
  key: MessageKey;
  density: number;
  perSquareMetre: number[]; // per thickness in thicknesses
  perSheet: number[];
  lowerRemaining: number; // load left for the contents; negative = the empty drawer is too heavy
  upperRemaining: number;
}
interface WeightTable {
  thicknesses: number[];
  slideLoad: number;
  rows: WeightRow[];
}

// Weight (kg) per m² of plywood with the given density (kg/m³) and thickness (mm).
const kilogramsPerSquareMetre = (density: number, thickness: number) => (density * thickness) / 1000;

// Weight (kg) of an empty lower and upper drawer, including front panel and stiffening battens (if any), for plywood
// of the given density (kg/m³; default the density the book calculates with).
function weights({ cabinet, part }: Pick<Model, 'cabinet' | 'part'>, density = DENSITY): DrawerWeights {
  const perSquareMetre = (thickness: number) => kilogramsPerSquareMetre(density, thickness);
  const squareMetres = (id: PartId) => {
    const shown = part(id);
    return (shown.outline ? area(shown.outline) : shown.length * shown.width) / 1e6;
  };
  // Side, drawer front and back panel and battens are 18 mm; the bottom is 9 mm; the front panel FRONT_THICKNESS.
  const drawerWeight = (suffix: 'Lower' | 'Upper', drawer: Drawer) =>
    (2 * squareMetres(`drawerSide${suffix}`) +
      squareMetres(`drawerFront${suffix}`) +
      squareMetres(`drawerBack${suffix}`) +
      (drawer.battenPositions.length ? drawer.battenPositions.length * squareMetres('batten') : 0)) *
      perSquareMetre(THICKNESS) +
    squareMetres(`drawerBottom${suffix}`) * perSquareMetre(THICKNESS_9) +
    squareMetres(`frontPanel${suffix}`) * perSquareMetre(FRONT_THICKNESS);
  return {
    lowerDrawerWeight: drawerWeight('Lower', cabinet.lowerDrawer),
    upperDrawerWeight: drawerWeight('Upper', cabinet.upperDrawer),
  };
}

// Weight table per plywood type: weight per m² and per sheet for each thickness used, the empty drawers and the load
// that is left for the contents with slides of SLIDE_MIN_LOAD_KG per pair (negative = the empty drawer is too heavy).
function weightTable(
  model: Model,
  { sheetLength, sheetWidth }: Pick<Settings, 'sheetLength' | 'sheetWidth'>,
): WeightTable {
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

export type { DrawerWeights, WeightRow, WeightTable };
export { weights, weightTable };
