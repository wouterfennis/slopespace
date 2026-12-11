'use strict';
const {
  DENSITY,
  ASSUMED_CONTENTS_KG,
  SCREW_PITCH,
  GAP,
  THICKNESS,
  THICKNESS_9,
  GROOVE_DEPTH,
  GROOVE_OFFSET,
  FRONT_PANEL_SCREWS,
} = require('../constants');
const { hardwareParams } = require('../hardware');

// Assembly steps and points of attention as lines of text. Part numbers come from the model (numberOf).
function makeAssembly({ settings, model, weight, t }) {
  const { formatNumber } = t;
  const hardware = hardwareParams(formatNumber);
  const { installation, flatDepth } = settings;
  const { roofAngle, bevelAngle, cabinet, jointScrewsAt, numberOf, hasTop, hasBattens } = model;
  const { lowerDrawer, upperDrawer } = cabinet;
  const { lowerDrawerWeight, upperDrawerWeight } = weight;
  const frontDiagonal = Math.hypot(cabinet.width, cabinet.height),
    lowerDiagonal = Math.hypot(cabinet.boxWidth, lowerDrawer.depth),
    upperDiagonal = Math.hypot(cabinet.boxWidth, upperDrawer.depth);
  const screwsPerCorner = {
    base: jointScrewsAt(THICKNESS / 2).length,
    divider: jointScrewsAt((cabinet.dividerBottom + cabinet.dividerTop) / 2).length,
    top: jointScrewsAt(cabinet.height - THICKNESS / 2).length,
  };
  const battenPositions = (drawer) => drawer.battenPositions.join(' ' + t('common.and') + ' ');
  const steps = [
    t(upperDrawer.isSloped ? 'assembly.step.cut' : 'assembly.step.cutNoDrawerPair', {
      sideWallNumber: numberOf('sideWall'),
      drawerSideUpperNumber: numberOf('drawerSideUpper'),
    }),
    hasTop
      ? t('assembly.step.bevel', {
          baseNumber: numberOf('base'),
          dividerNumber: numberOf('divider'),
          topNumber: numberOf('top'),
          bevel: formatNumber(bevelAngle),
        })
      : t('assembly.step.bevelNoTop', {
          baseNumber: numberOf('base'),
          dividerNumber: numberOf('divider'),
          bevel: formatNumber(bevelAngle),
        }),
    t('assembly.step.drill', hardware),
    t('assembly.step.grooves', {
      drawerSideLowerNumber: numberOf('drawerSideLower'),
      drawerSideUpperNumber: numberOf('drawerSideUpper'),
      drawerFrontLowerNumber: numberOf('drawerFrontLower'),
      drawerFrontUpperNumber: numberOf('drawerFrontUpper'),
      drawerBackLowerNumber: numberOf('drawerBackLower'),
      drawerBackUpperNumber: numberOf('drawerBackUpper'),
      width: THICKNESS_9,
      depth: GROOVE_DEPTH,
      offset: GROOVE_OFFSET,
    }),
    t('assembly.step.cabinet', {
      ...hardware,
      baseNumber: numberOf('base'),
      sideWallNumber: numberOf('sideWall'),
      cornerScrewsBase: screwsPerCorner.base,
    }),
    hasTop
      ? t('assembly.step.divider', {
          dividerNumber: numberOf('divider'),
          lowerCompartment: cabinet.lowerCompartment,
          cornerScrewsDivider: screwsPerCorner.divider,
          topNumber: numberOf('top'),
          upperCompartment: cabinet.upperCompartment,
          cornerScrewsTop: screwsPerCorner.top,
        })
      : t('assembly.step.dividerNoTop', {
          dividerNumber: numberOf('divider'),
          lowerCompartment: cabinet.lowerCompartment,
          upperCompartment: cabinet.upperCompartment,
          cornerScrewsDivider: screwsPerCorner.divider,
        }),
    t('assembly.step.square', {
      ...hardware,
      frontDiagonal: formatNumber(frontDiagonal),
      cabinetWidth: cabinet.width,
      cabinetHeight: cabinet.height,
      backPanelNumber: numberOf('backPanel'),
      screwPitch: SCREW_PITCH,
    }),
    t('assembly.step.boxes', {
      ...hardware,
      drawerBottomLowerNumber: numberOf('drawerBottomLower'),
      drawerBottomUpperNumber: numberOf('drawerBottomUpper'),
      lowerDiagonal: formatNumber(lowerDiagonal),
      upperDiagonal: formatNumber(upperDiagonal),
    }),
    ...(hasBattens
      ? [
          t('assembly.step.bottoms', {
            battenNumber: numberOf('batten'),
            lowerBattenPositions: battenPositions(lowerDrawer),
            upperBattenPositions: battenPositions(upperDrawer),
          }),
        ]
      : []),
    t('assembly.step.slides', {
      lowerSlideHeight: lowerDrawer.bottom,
      upperSlideHeight: upperDrawer.bottom,
      lowerSlideLength: lowerDrawer.depth,
      upperSlideLength: upperDrawer.depth,
    }),
    t('assembly.step.drawerParts'),
    t('assembly.step.fronts', {
      ...hardware,
      gap: GAP,
      screws: FRONT_PANEL_SCREWS,
      frontPanelLowerNumber: numberOf('frontPanelLower'),
      frontPanelUpperNumber: numberOf('frontPanelUpper'),
    }),
    t('assembly.step.handles', hardware),
    t('assembly.step.install'),
  ];
  const notes = [
    t(hasTop ? 'assembly.note.profile' : 'assembly.note.profileNoFlat', {
      flatDepth,
      angle: formatNumber(roofAngle),
      roomDepth: installation.depth,
    }),
    t('assembly.note.weight', {
      lowerWeight: lowerDrawerWeight.toFixed(0),
      upperWeight: upperDrawerWeight.toFixed(0),
      density: DENSITY,
      contentsLow: ASSUMED_CONTENTS_KG[0],
      contentsHigh: ASSUMED_CONTENTS_KG[1],
      lowerTotalLow: Math.round(lowerDrawerWeight + ASSUMED_CONTENTS_KG[0]),
      lowerTotalHigh: Math.round(lowerDrawerWeight + ASSUMED_CONTENTS_KG[1]),
    }),
    t('assembly.note.slideLength', {
      lowerSlideLength: lowerDrawer.depth,
      upperSlideLength: upperDrawer.depth,
      upperMaxLength: cabinet.maxSlideLength(upperDrawer.bottom),
      lowerMaxLength: cabinet.maxSlideLength(lowerDrawer.bottom),
    }),
    ...(upperDrawer.isSloped
      ? [
          t('assembly.note.wedge', {
            upperFrontHeight: upperDrawer.height,
            upperBackHeight: upperDrawer.backHeight,
          }),
        ]
      : []),
    t(hasBattens ? 'assembly.note.bottomCapacity' : 'assembly.note.bottomCapacityNoBattens', {
      thickness: THICKNESS_9,
    }),
  ];
  return { steps, notes };
}

module.exports = { makeAssembly };
