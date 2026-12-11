'use strict';
// All derived dimensions and parts for the given settings (see config.js: makeSettings).
const { THICKNESS } = require('../constants');
const { makeGeometry } = require('./geometry');
const { buildCabinet, drawerSideProfile } = require('./cabinet');
const { buildParts } = require('./parts');
const { jointScrewPositions, cornerScrewPositions, frontPanelScrewPositions } = require('./screws');

function buildModel(settings, t) {
  const geometry = makeGeometry(settings.installation, settings.flatDepth);
  const cabinet = buildCabinet(settings, geometry, t);
  const frontPanelScrews = frontPanelScrewPositions(cabinet.boxInnerWidth);
  if (!frontPanelScrews) throw new Error(t('model.error.narrow', { innerWidth: cabinet.boxInnerWidth }));
  const { parts, sideWallOutline, backPanelLength } = buildParts({ geometry, cabinet, battens: settings.battens, t });

  const part = (id) => {
    const found = parts.find((candidate) => candidate.id === id);
    if (!found) throw new Error('Unknown part: ' + id); // programming error, not a user error
    return found;
  };
  const numberOf = (id) => part(id).number;

  // The side wall as (depth, height above the bottom of the cabinet), for views in cabinet coordinates.
  const sideWallProfile = sideWallOutline.map(([depth, fromTop]) => [depth, cabinet.height - fromTop]);

  // Heights (middle of the panel) of the cabinet joints: base, divider and (if any) top.
  const jointHeights = [
    THICKNESS / 2,
    (cabinet.dividerBottom + cabinet.dividerTop) / 2,
    ...(geometry.hasTop ? [cabinet.height - THICKNESS / 2] : []),
  ];
  // Screws of the cabinet joint at a height, measured from the front.
  const jointScrewsAt = (height) => jointScrewPositions(geometry.backPanelInnerAt(height));

  return {
    ...geometry,
    hasBattens: settings.battens,
    cabinet,
    frontPanelScrews,
    jointHeights,
    jointScrewsAt,
    cornerScrewPositions,
    drawerSideProfile,
    sideWallOutline,
    sideWallProfile,
    backPanelLength,
    parts,
    part,
    numberOf,
  };
}

module.exports = { buildModel };
