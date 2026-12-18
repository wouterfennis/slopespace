// Geometry of the installation space, the sloped roof and the sloped back panel. The single source for these
// formulas: the model and the form limits (limits.ts) both use it.
//
// Coordinates: x along the width, y = depth from the front of the cabinet (the drawer front panels are at
// y = -FRONT_THICKNESS), z = height from the bottom of the cabinet.
import {
  THICKNESS_9,
  FRONT_THICKNESS,
  SIDE_CLEARANCE,
  HEIGHT_CLEARANCE,
  BACK_PANEL_CLEARANCE,
  DRAWER_SIDE_CLEARANCE,
} from '../constants.ts';
import type { Geometry, Installation, Space } from '../types.ts';

// installation: { width, height, depth } of the installation space; flatDepth: flat part of the ceiling (0 = none).
function makeGeometry(installation: Installation, flatDepth: number): Geometry {
  const slope = (installation.depth - flatDepth) / installation.height; // depth per mm of height of the sloped roof
  const roofAngle = (Math.atan(1 / slope) * 180) / Math.PI;
  const bevelAngle = 90 - roofAngle; // saw blade tilt for the bevelled back edges (base and top)
  // Edges of the installation space in cabinet coordinates.
  const space: Space = {
    left: -SIDE_CLEARANCE,
    right: installation.width - SIDE_CLEARANCE,
    floor: -HEIGHT_CLEARANCE / 2,
    ceiling: installation.height - HEIGHT_CLEARANCE / 2,
    depthAtFloor: installation.depth - FRONT_THICKNESS,
    depthAtCeiling: flatDepth - FRONT_THICKNESS,
  };
  // Horizontal thickness of the 9 mm sloped back panel.
  const backPanelHorizontalThickness = Math.round(THICKNESS_9 * Math.hypot(1, slope));
  const ceilingDepthAt = (z: number) => space.depthAtCeiling + (space.ceiling - z) * slope;
  const backPanelOuterAt = (z: number) => ceilingDepthAt(z) - BACK_PANEL_CLEARANCE;
  const backPanelInnerAt = (z: number) => backPanelOuterAt(z) - backPanelHorizontalThickness;
  // Highest point a drawer side may reach at the given depth (it keeps DRAWER_SIDE_CLEARANCE from the back panel).
  const highestDrawerSideAt = (depth: number) =>
    space.ceiling - (depth + DRAWER_SIDE_CLEARANCE - backPanelInnerAt(space.ceiling)) / slope;

  // flatDepth 0 = no flat ceiling: the roof slopes all the way to the front, so the cabinet has no top panel and is
  // only as high as the sloped back panel still reaches the front edge (the side walls end in a point).
  const hasTop = flatDepth > 0;
  const maxCabinetHeight = installation.height - HEIGHT_CLEARANCE;
  const apexHeight = Math.floor(
    space.ceiling - (BACK_PANEL_CLEARANCE + backPanelHorizontalThickness - space.depthAtCeiling) / slope,
  );
  const cabinetHeight = hasTop ? maxCabinetHeight : Math.min(maxCabinetHeight, apexHeight);

  return {
    slope,
    roofAngle,
    bevelAngle,
    space,
    backPanelHorizontalThickness,
    ceilingDepthAt,
    backPanelOuterAt,
    backPanelInnerAt,
    highestDrawerSideAt,
    hasTop,
    cabinetHeight,
  };
}

// Does a cabinet with a top panel get side walls that do not end in front of the front edge?
function topFits(installation: Installation, flatDepth: number): boolean {
  const geometry = makeGeometry(installation, flatDepth);
  return geometry.backPanelInnerAt(geometry.cabinetHeight) >= 0;
}

// Smallest whole flatDepth (mm) for which a top panel fits; 0 itself is always allowed (no flat ceiling, no top).
function minFlatDepth(installation: Installation): number {
  for (let flatDepth = 1; flatDepth < installation.depth; flatDepth++) {
    if (topFits(installation, flatDepth)) {
      return flatDepth;
    }
  }
  return installation.depth;
}

export { makeGeometry, topFits, minFlatDepth };
