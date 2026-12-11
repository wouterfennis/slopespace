'use strict';
const {
  HANDLE_SPACING,
  HANDLES_PER_DRAWER,
  BOLTS_PER_HANDLE,
  BOLT_EXTRA_LENGTH,
  SCREW_PITCH,
  SCREWS_PER_BATTEN,
  SPARE_SCREWS,
  SLIDE_HEIGHT,
  THICKNESS,
  FRONT_THICKNESS,
  DIMENSION_STEP,
} = require('../constants');
const { hardwareParams } = require('../hardware');

const DRAWERS = 2;

// Hardware and material: [[header], [item, quantity, remark], ...]
function makePartsList({ settings, model, nesting, t }) {
  const { sheetLength, sheetWidth } = settings;
  const hardware = hardwareParams(t.formatNumber);
  const {
    cabinet,
    frontPanelScrews,
    jointHeights,
    jointScrewsAt,
    cornerScrewPositions,
    backPanelLength,
    part,
    hasBattens,
  } = model;
  const drawers = [cabinet.lowerDrawer, cabinet.upperDrawer];
  // Both sides of a drawer: screws into the drawer front and into the drawer back panel.
  const drawerCornerScrews = (drawer) =>
    2 * cornerScrewPositions(drawer.height).length + 2 * cornerScrewPositions(drawer.backHeight).length;
  const cabinetScrews = 2 * jointHeights.reduce((sum, height) => sum + jointScrewsAt(height).length, 0);
  const cornerScrews = drawers.reduce((sum, drawer) => sum + drawerCornerScrews(drawer), 0);
  const screwsAlong = (length) => Math.round(length / SCREW_PITCH);
  // Back panel: one row along every cabinet joint (base, divider, top if any) and one along both side edges.
  const backPanelScrews =
    jointHeights.length * screwsAlong(part('backPanel').length) + 2 * screwsAlong(backPanelLength);
  // Front panels: from the inside through the 18 mm drawer front; battens: from below through the bottom.
  const frontPanelScrewCount = DRAWERS * frontPanelScrews.length;
  const bottomScrews =
    frontPanelScrewCount + drawers.reduce((sum, drawer) => sum + SCREWS_PER_BATTEN * drawer.battenPositions.length, 0);
  const handles = DRAWERS * HANDLES_PER_DRAWER;
  const boltLength = Math.ceil((FRONT_THICKNESS + THICKNESS + BOLT_EXTRA_LENGTH) / DIMENSION_STEP) * DIMENSION_STEP;
  // One spacer block per compartment height (the divider and the top are placed on them).
  const spacerHeights = [cabinet.lowerCompartment, cabinet.upperCompartment];
  const withSpare = (needed, spare) => [needed + spare, t('partsList.needPlusSpare', { needed })];
  return [
    [t('partsList.col.item'), t('csv.col.quantity'), t('csv.col.remark')],
    [t('partsList.plywood18', { sheetLength, sheetWidth }), nesting.sheets18.length, t('partsList.seeLayout')],
    [t('partsList.plywood9', { sheetLength, sheetWidth }), nesting.sheets9.length, t('partsList.backAndBottoms')],
    [
      t('partsList.slides', { length: cabinet.lowerDrawer.depth, slideHeight: SLIDE_HEIGHT }),
      t('partsList.onePair'),
      t('partsList.slidesLowerNote', hardware),
    ],
    [
      t('partsList.slides', { length: cabinet.upperDrawer.depth, slideHeight: SLIDE_HEIGHT }),
      t('partsList.onePair'),
      t('partsList.slidesUpperNote', hardware),
    ],
    [
      t('partsList.handle', { ...hardware, spacing: HANDLE_SPACING }),
      handles,
      t('partsList.perDrawer', { count: HANDLES_PER_DRAWER }),
    ],
    [t('partsList.bolts', { ...hardware, length: boltLength }), handles * BOLTS_PER_HANDLE, t('partsList.withWashers')],
    [t('partsList.screwsCabinet', hardware), ...withSpare(cabinetScrews, SPARE_SCREWS.cabinet)],
    [t('partsList.screwsCorners', hardware), ...withSpare(cornerScrews, SPARE_SCREWS.corners)],
    [t('partsList.screwsBackPanel', hardware), ...withSpare(backPanelScrews, SPARE_SCREWS.backPanel)],
    [
      t(hasBattens ? 'partsList.screwsFrontPanelsBattens' : 'partsList.screwsFrontPanels', hardware),
      ...withSpare(bottomScrews, SPARE_SCREWS.frontPanels),
    ],
    [t('partsList.mountingScrews'), t('partsList.seePackaging'), t('partsList.usuallySupplied')],
    [t('partsList.glue'), t('partsList.oneBottle'), t(hasBattens ? 'partsList.forBattens' : 'partsList.forCorners')],
    [
      t('partsList.spacers'),
      spacerHeights.length,
      t('partsList.spacerHeights', {
        lowerCompartment: cabinet.lowerCompartment,
        upperCompartment: cabinet.upperCompartment,
      }),
    ],
  ];
}

module.exports = { makePartsList };
