'use strict';
const {
  DENSITY,
  ASSUMED_CONTENTS_KG,
  SCREW_PITCH,
  GAP,
  THICKNESS_9,
  GROOVE_DEPTH,
  GROOVE_OFFSET,
} = require('../constants');

// Assembly steps and points of attention as lines of text. Part numbers come from the model (nr).
function makeAssembly({ cfg, model, weight, t }) {
  const { fmt } = t;
  const { IN, FLAT_DEPTH } = cfg;
  const { ANG, BEVEL, maxSlideLength, cabinet, rowsAt, nr, hasTop, hasBattens } = model;
  const { wLow, wUp } = weight;
  const n = (id) => nr(id);
  const diagCar = Math.hypot(cabinet.W, cabinet.H),
    diagLow = Math.hypot(cabinet.boxW, cabinet.low.D),
    diagUp = Math.hypot(cabinet.boxW, cabinet.up.D);
  const steps = [
    t('assembly.step.cut', { nSideWall: n('sideWall'), nDrawerSideUpper: n('drawerSideUpper') }),
    hasTop
      ? t('assembly.step.bevel', { nBase: n('base'), nDivider: n('divider'), nTop: n('top'), bevel: fmt(BEVEL) })
      : t('assembly.step.bevelNoTop', { nBase: n('base'), nDivider: n('divider'), bevel: fmt(BEVEL) }),
    t('assembly.step.drill'),
    t('assembly.step.grooves', {
      nDrawerSideLower: n('drawerSideLower'),
      nDrawerSideUpper: n('drawerSideUpper'),
      nDrawerFrontLower: n('drawerFrontLower'),
      nDrawerFrontUpper: n('drawerFrontUpper'),
      width: THICKNESS_9,
      depth: GROOVE_DEPTH,
      offset: GROOVE_OFFSET,
    }),
    t('assembly.step.cabinet', { nBase: n('base'), nSideWall: n('sideWall'), cornerScrewsBase: rowsAt(9).length }),
    hasTop
      ? t('assembly.step.divider', {
          nDivider: n('divider'),
          lowerCompartment: cabinet.compLow,
          cornerScrewsDivider: rowsAt((cabinet.shelf0 + cabinet.shelf1) / 2).length,
          nTop: n('top'),
          upperCompartment: cabinet.compUp,
          cornerScrewsTop: rowsAt(cabinet.H - 9).length,
        })
      : t('assembly.step.dividerNoTop', {
          nDivider: n('divider'),
          lowerCompartment: cabinet.compLow,
          upperCompartment: cabinet.compUp,
          cornerScrewsDivider: rowsAt((cabinet.shelf0 + cabinet.shelf1) / 2).length,
        }),
    t('assembly.step.square', {
      frontDiagonal: fmt(diagCar),
      cabinetWidth: cabinet.W,
      cabinetHeight: cabinet.H,
      nBackPanel: n('backPanel'),
      screwPitch: SCREW_PITCH,
    }),
    t('assembly.step.boxes', {
      nDrawerBottomLower: n('drawerBottomLower'),
      nDrawerBottomUpper: n('drawerBottomUpper'),
      lowerDiagonal: fmt(diagLow),
      upperDiagonal: fmt(diagUp),
    }),
    t(hasBattens ? 'assembly.step.bottoms' : 'assembly.step.bottomsNoBattens', {
      nDrawerBottomLower: n('drawerBottomLower'),
      nDrawerBottomUpper: n('drawerBottomUpper'),
      screwPitch: SCREW_PITCH,
      nBatten: hasBattens ? n('batten') : 0,
      lowerBattPositions: cabinet.low.batt.join(' ' + t('common.and') + ' '),
      upperBattPositions: cabinet.up.batt.join(' ' + t('common.and') + ' '),
    }),
    t('assembly.step.slides', {
      lowerSlideZ: cabinet.low.zs,
      upperSlideZ: cabinet.up.zs,
      lowerSlideLength: cabinet.low.D,
      upperSlideLength: cabinet.up.D,
    }),
    t('assembly.step.drawerParts'),
    t('assembly.step.fronts', {
      gap: GAP,
      nFrontPanelLower: n('frontPanelLower'),
      nFrontPanelUpper: n('frontPanelUpper'),
    }),
    t('assembly.step.handles'),
    t('assembly.step.install'),
  ];
  const notes = [
    t(hasTop ? 'assembly.note.profile' : 'assembly.note.profileNoFlat', {
      flatDepth: FLAT_DEPTH,
      angle: fmt(ANG),
      roomDepth: IN.D,
    }),
    t('assembly.note.weight', {
      lowerWeight: wLow.toFixed(0),
      upperWeight: wUp.toFixed(0),
      density: DENSITY,
      contentsLow: ASSUMED_CONTENTS_KG[0],
      contentsHigh: ASSUMED_CONTENTS_KG[1],
      lowerTotalLow: Math.round(wLow + ASSUMED_CONTENTS_KG[0]),
      lowerTotalHigh: Math.round(wLow + ASSUMED_CONTENTS_KG[1]),
    }),
    t('assembly.note.slideLength', {
      lowerSlideLength: cabinet.low.D,
      upperSlideLength: cabinet.up.D,
      upperMaxLength: maxSlideLength(cabinet.up.zs),
      lowerMaxLength: maxSlideLength(cabinet.low.zs),
    }),
    t('assembly.note.wedge', { upperFrontHeight: cabinet.up.Hf, upperBackHeight: cabinet.up.hb }),
    t(hasBattens ? 'assembly.note.bottomCapacity' : 'assembly.note.bottomCapacityNoBattens'),
  ];
  return { steps, notes };
}

module.exports = { makeAssembly };
