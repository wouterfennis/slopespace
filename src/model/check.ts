// Check measurements: where to measure in the installation space before sawing, what the room should measure there
// according to dimensions.json (expected) and what the cabinet needs there at least (minimum).
//
// Coordinates on the site: depth from the front of the opening (= front of the drawer front panels), height above the
// floor. The cabinet stands on the floor, so its height above the floor is its height above its own underside.
import { FRONT_THICKNESS, BACK_PANEL_CLEARANCE, DIMENSION_STEP, CHECK_STEP, CHECK_MAX_STATIONS } from '../constants.ts';
import type { CheckMeasurements, Model, Settings } from '../types.ts';

function checkMeasurements(settings: Settings, model: Model): CheckMeasurements {
  const { installation } = settings;
  const { space, slope, backPanelOuterAt } = model.geometry;
  const { cabinet } = model;
  // Cabinet coordinate y of a site depth.
  const toY = (depth: number) => depth - FRONT_THICKNESS;

  // Height of the roof above the floor at a site depth, as dimensions.json describes it.
  const roofHeightAt = (depth: number) => {
    const y = toY(depth);
    const z = y <= space.depthAtCeiling ? space.ceiling : space.ceiling - (y - space.depthAtCeiling) / slope;
    return z - space.floor;
  };
  // Highest point of the cabinet at a site depth: the front panels and side walls up to the cabinet height, behind
  // that the outside of the sloped back panel. 0 = the cabinet does not reach this deep.
  const cabinetHeightAt = (depth: number) => {
    const y = toY(depth);
    const underBackPanel = space.ceiling - (y + BACK_PANEL_CLEARANCE - space.depthAtCeiling) / slope;
    return Math.max(0, Math.min(cabinet.height, underBackPanel));
  };
  // Depth of the cabinet on the floor (the lower back edge of the back panel).
  const cabinetFloorDepth = backPanelOuterAt(0) + FRONT_THICKNESS;
  // Depth of the cabinet at its top (the upper back edge of the back panel).
  const cabinetTopDepth = backPanelOuterAt(cabinet.height) + FRONT_THICKNESS;

  // Height measuring points: every CHECK_STEP (or a multiple, so there are at most CHECK_MAX_STATIONS), plus the end
  // of the flat ceiling instead of the regular points closer than half a step to it; only where the cabinet is.
  const step = Math.max(CHECK_STEP, Math.ceil(installation.depth / CHECK_MAX_STATIONS / CHECK_STEP) * CHECK_STEP);
  let depths: number[] = [];
  for (let depth = 0; depth < cabinetFloorDepth; depth += step) {
    depths.push(depth);
  }
  const { flatDepth } = settings;
  if (flatDepth >= step / 2 && flatDepth < cabinetFloorDepth) {
    depths = depths.filter((depth) => depth === 0 || Math.abs(depth - flatDepth) >= step / 2);
    depths.push(flatDepth);
    depths.sort((a, b) => a - b);
  }
  const heights = depths
    .map((depth) => ({ depth, expectedRaw: roofHeightAt(depth), minimumRaw: cabinetHeightAt(depth) }))
    .filter((point) => point.minimumRaw > 0)
    .map((point, index) => ({
      ...point,
      number: index + 1,
      expected: Math.round(point.expectedRaw),
      minimum: Math.ceil(point.minimumRaw),
    }));

  // Depth along the floor up to the roof.
  const floorDepth = {
    expected: installation.depth,
    minimum: Math.ceil(cabinetFloorDepth),
  };

  // Widths: at the front low and at the top of the cabinet, and at the back on the floor.
  const backDepth = Math.max(0, Math.floor((cabinetFloorDepth - DIMENSION_STEP) / DIMENSION_STEP) * DIMENSION_STEP);
  const widths = [
    { depth: 0, height: 0 },
    { depth: 0, height: cabinet.height },
    { depth: backDepth, height: 0 },
  ].map((point, index) => ({
    ...point,
    number: index + 1,
    expected: installation.width,
    minimum: cabinet.width,
  }));

  // Smallest room between the sloped roof and the cabinet over the height measuring points under the slope
  // (null when there are none).
  const sloped = heights.filter((point) => point.depth > flatDepth);
  const smallestMargin = sloped.length
    ? Math.min(...sloped.map((point) => point.expectedRaw - point.minimumRaw))
    : null;

  return {
    heights,
    floorDepth,
    widths,
    smallestMargin,
    cabinetFloorDepth,
    cabinetTopDepth,
    roofHeightAt,
    cabinetHeightAt,
  };
}

export { checkMeasurements };
