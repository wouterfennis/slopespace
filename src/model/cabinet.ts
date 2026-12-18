// Derived dimensions of the cabinet, the two drawers and the drawer front panels.
import {
  THICKNESS,
  SIDE_CLEARANCE,
  GAP,
  SLIDE_HEIGHT,
  DRAWER_CLEARANCE_BOTTOM,
  DRAWER_HEIGHT_LOSS,
  DRAWER_SIDE_CLEARANCE,
  DIMENSION_STEP,
  BATTEN_TWO_FROM_DEPTH,
} from '../constants.ts';
import { minFlatDepth } from './geometry.ts';
import type {
  Cabinet,
  Drawer,
  DrawerPosition,
  FrontPanel,
  Geometry,
  Point,
  Polygon,
  Settings,
  Translator,
} from '../types.ts';

const roundToStep = (value: number) => Math.round(value / DIMENSION_STEP) * DIMENSION_STEP;
const floorToStep = (value: number) => Math.floor(value / DIMENSION_STEP) * DIMENSION_STEP;

function buildCabinet(settings: Settings, geometry: Geometry, t: Translator): Cabinet {
  const { installation, flatDepth, slideLengthLower, slideLengthUpper, slideClearance, battens } = settings;
  const { slope, space, backPanelInnerAt, highestDrawerSideAt, hasTop, cabinetHeight } = geometry;

  if (hasTop && backPanelInnerAt(cabinetHeight) < 0) {
    throw new Error(
      t('model.error.flatTooShallow', {
        flatDepth,
        overshoot: (-backPanelInnerAt(cabinetHeight)).toFixed(1),
        minimum: minFlatDepth(installation),
      }),
    );
  }

  const width = installation.width - 2 * SIDE_CLEARANCE;
  const innerWidth = width - 2 * THICKNESS;
  const boxWidth = innerWidth - 2 * slideClearance;
  const lowerCompartment = settings.config.layout.lowerCompartmentHeight;
  // There is no divider: the lower compartment ends and the upper one starts at drawerBoundary.
  const drawerBoundary = THICKNESS + lowerCompartment;
  const upperCompartment = cabinetHeight - (hasTop ? THICKNESS : 0) - drawerBoundary;
  if (upperCompartment <= 0) {
    throw new Error(t('model.error.noUpperCompartment'));
  }

  // Longest slide (mm) for which the back of a drawer with its bottom at drawerBottom is still SLIDE_HEIGHT high.
  const maxSlideLength = (drawerBottom: number) =>
    Math.floor(
      (space.ceiling - drawerBottom - SLIDE_HEIGHT) * slope - DRAWER_SIDE_CLEARANCE + backPanelInnerAt(space.ceiling),
    );

  // depth = slide length = depth of the drawer box; bottom = underside of the box = underside of the slide.
  function buildDrawer(depth: number, bottom: number, compartment: number, position: DrawerPosition): Drawer {
    const configField = position === 'lower' ? 'slides.lengthLower' : 'slides.lengthUpper';
    const drawerName = position === 'lower' ? t('model.drawerLower') : t('model.drawerUpper');
    // The box needs room for its drawer front and back panel.
    if (depth <= 2 * THICKNESS) {
      throw new Error(t('model.error.slideTooShort', { configField, length: depth, minLength: 2 * THICKNESS }));
    }
    // Sides and drawer front run down to the underside of the box; the bottom sits in a groove.
    const height = compartment - DRAWER_HEIGHT_LOSS;
    if (height < SLIDE_HEIGHT) {
      throw new Error(
        t('model.error.compartmentLow', {
          drawer: drawerName,
          compartment,
          frontHeight: height,
          minHeight: SLIDE_HEIGHT,
        }),
      );
    }
    // The roof leaves this much room at the back of the drawer.
    const roomAtBack = highestDrawerSideAt(depth) - bottom;
    if (floorToStep(roomAtBack) < SLIDE_HEIGHT) {
      throw new Error(
        t('model.error.slideTooLong', {
          configField,
          length: depth,
          drawer: drawerName,
          maxLength: maxSlideLength(bottom),
          backHeight: roomAtBack.toFixed(1),
        }),
      );
    }
    // The back panel is never higher than the box itself (a low compartment under a high roof gives a rectangular side).
    const backHeight = Math.min(floorToStep(roomAtBack), height);
    // The top edge of the side runs level from the front up to slopeStart, then follows the roof down to the back.
    const slopeStart = depth - (height - backHeight) * slope;
    if (slopeStart < 0) {
      throw new Error(
        t('model.error.invalidShape', { drawer: drawerName, overshoot: (-slopeStart).toFixed(1), configField }),
      );
    }
    let battenPositions: number[] = [];
    if (battens) {
      const count = depth > BATTEN_TWO_FROM_DEPTH ? 2 : 1;
      battenPositions = Array.from({ length: count }, (_, i) =>
        roundToStep(THICKNESS + ((depth - 2 * THICKNESS) * (i + 1)) / (count + 1)),
      );
    }
    return {
      position,
      depth,
      bottom,
      compartment,
      height,
      slideTop: bottom + SLIDE_HEIGHT,
      backHeight,
      isSloped: backHeight < height,
      slopeStart,
      battenPositions,
    };
  }
  const lowerDrawer = buildDrawer(slideLengthLower, THICKNESS + DRAWER_CLEARANCE_BOTTOM, lowerCompartment, 'lower');
  const upperDrawer = buildDrawer(
    slideLengthUpper,
    drawerBoundary + DRAWER_CLEARANCE_BOTTOM,
    upperCompartment,
    'upper',
  );

  // Drawer front panels: the gap between them is at the boundary between the drawers.
  const lowerFrontHeight = Math.round(drawerBoundary - GAP / 2 + 0.5);
  const lowerFrontPanel: FrontPanel = { bottom: 0, height: lowerFrontHeight };
  const upperFrontPanel: FrontPanel = {
    bottom: lowerFrontHeight + GAP,
    height: cabinetHeight - lowerFrontHeight - GAP,
  };

  return {
    width,
    height: cabinetHeight,
    innerWidth,
    boxWidth,
    boxInnerWidth: boxWidth - 2 * THICKNESS,
    slideClearance,
    lowerCompartment,
    upperCompartment,
    drawerBoundary,
    lowerDrawer,
    upperDrawer,
    lowerFrontPanel,
    upperFrontPanel,
    handleCentres: [width / 4, (width * 3) / 4],
    maxSlideLength,
  };
}

// Side of a drawer as (depth, height above the underside of the box). Rectangle, or a pentagon when the roof
// cuts off the top back corner.
function drawerSideProfile(drawer: Drawer): Polygon {
  const { depth, height, backHeight, slopeStart } = drawer;
  const slopeCorner: Polygon = drawer.isSloped ? [[slopeStart, height]] : [];
  return [[0, 0], [depth, 0], [depth, backHeight], ...slopeCorner, [0, height]];
}

// The same side as it is drawn on a part drawing: (depth, distance from the top edge).
const drawerSideOutline = (drawer: Drawer): Polygon =>
  drawerSideProfile(drawer).map(([depth, height]): Point => [depth, drawer.height - height]);

export { buildCabinet, drawerSideProfile, drawerSideOutline };
