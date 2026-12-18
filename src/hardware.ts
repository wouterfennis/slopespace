// Screw, bolt and drill sizes as named text parameters, formatted for the language (4.5×50 / 4,5×50).
// Every text that mentions hardware gets its sizes from here, so they always follow src/constants.ts.
import { SCREWS, HANDLE_BOLT, SLIDE_MIN_LOAD_KG, SQUARENESS_TOLERANCE } from './constants.ts';
import type { Translator } from './types.ts';

function hardwareParams(formatNumber: Translator['formatNumber']) {
  const screwSize = (screw: { diameter: number; length: number }) =>
    `${formatNumber(screw.diameter)}×${formatNumber(screw.length)}`;
  return {
    cabinetScrew: screwSize(SCREWS.cabinet),
    cabinetPilotHole: formatNumber(SCREWS.cabinet.pilotHole),
    cabinetPilotDepth: formatNumber(SCREWS.cabinet.pilotDepth),
    cabinetClearanceHole: formatNumber(SCREWS.cabinet.clearanceHole),
    cornerScrew: screwSize(SCREWS.drawerCorner),
    cornerPilotHole: formatNumber(SCREWS.drawerCorner.pilotHole),
    cornerPilotDepth: formatNumber(SCREWS.drawerCorner.pilotDepth),
    cornerClearanceHole: formatNumber(SCREWS.drawerCorner.clearanceHole),
    backPanelScrew: screwSize(SCREWS.backPanel),
    backPanelPilotHole: formatNumber(SCREWS.backPanel.pilotHole),
    frontPanelScrew: screwSize(SCREWS.frontPanel),
    frontPanelClearanceHole: formatNumber(SCREWS.frontPanel.clearanceHole),
    boltThread: formatNumber(HANDLE_BOLT.thread),
    handleHole: formatNumber(HANDLE_BOLT.hole),
    slideMinLoad: SLIDE_MIN_LOAD_KG,
    squarenessTolerance: formatNumber(SQUARENESS_TOLERANCE),
  };
}

export { hardwareParams };
