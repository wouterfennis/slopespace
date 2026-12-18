// All derived dimensions and parts for the given settings (see config.ts: makeSettings).
import { THICKNESS } from '../constants.ts';
import { makeGeometry } from './geometry.ts';
import { buildCabinet, drawerSideProfile } from './cabinet.ts';
import { buildParts } from './parts.ts';
import { jointScrewPositions, cornerScrewPositions, frontPanelScrewPositions } from './screws.ts';
import type { Model, PartId, Point, Settings, Translator } from '../types.ts';

function buildModel(settings: Settings, t: Translator): Model {
  const geometry = makeGeometry(settings.installation, settings.flatDepth);
  const cabinet = buildCabinet(settings, geometry, t);
  const frontPanelScrews = frontPanelScrewPositions(cabinet.boxInnerWidth);
  if (!frontPanelScrews) {
    throw new Error(t('model.error.narrow', { innerWidth: cabinet.boxInnerWidth }));
  }
  const { parts, sideWallOutline, backPanelLength } = buildParts({ geometry, cabinet, battens: settings.battens, t });

  const part = (id: PartId) => {
    const found = parts.find((candidate) => candidate.id === id);
    if (!found) {
      throw new Error(`Unknown part: ${id}`);
    } // programming error, not a user error
    return found;
  };
  const numberOf = (id: PartId) => part(id).number;

  // The side wall as (depth, height above the bottom of the cabinet), for views in cabinet coordinates.
  const sideWallProfile = sideWallOutline.map(([depth, fromTop]): Point => [depth, cabinet.height - fromTop]);

  // Heights (middle of the panel) of the cabinet joints: base and (if any) top.
  const jointHeights = [THICKNESS / 2, ...(geometry.hasTop ? [cabinet.height - THICKNESS / 2] : [])];
  // Screws of the cabinet joint at a height, measured from the front.
  const jointScrewsAt = (height: number) => jointScrewPositions(geometry.backPanelInnerAt(height));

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

export { buildModel };
