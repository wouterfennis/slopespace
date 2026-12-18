// The parts to cut, in drawing order. Every part has a key (id); its number follows the order.
import {
  THICKNESS,
  THICKNESS_9,
  FRONT_THICKNESS,
  GROOVE_DEPTH,
  GROOVE_OFFSET,
  DIMENSION_STEP,
  BATTEN_HEIGHT,
} from '../constants.ts';
import { drawerSideOutline } from './cabinet.ts';
import type { Cabinet, Drawer, FrontPanel, Geometry, MessageKey, Part, PartId, Polygon, Translator } from '../types.ts';

/** A part before it gets its number and grain: both follow from its place in the list and its id. */
type NewPart = Omit<Part, 'number' | 'grain'>;
/** A plywood panel before it gets its thickness and material. */
type PanelFields = Omit<NewPart, 'thickness' | 'material'>;
type Suffix = 'Lower' | 'Upper';

// Parts that are out of sight or where the grain does not matter may be rotated on the sheet. All other parts have
// their grain along the length of the sheet.
const FREE_GRAIN_IDS = new Set<PartId>([
  'backPanel',
  'drawerFrontLower',
  'drawerBackLower',
  'drawerFrontUpper',
  'drawerBackUpper',
  'drawerBottomLower',
  'drawerBottomUpper',
  'batten',
]);

// Translation key of the name of every part (kept literal so the i18n test can find them).
const NAME_KEYS: Record<PartId, MessageKey> = {
  sideWall: 'part.sideWall.name',
  top: 'part.top.name',
  base: 'part.base.name',
  frontPanelLower: 'part.frontPanelLower.name',
  frontPanelUpper: 'part.frontPanelUpper.name',
  backPanel: 'part.backPanel.name',
  drawerSideLower: 'part.drawerSideLower.name',
  drawerFrontLower: 'part.drawerFrontLower.name',
  drawerBackLower: 'part.drawerBackLower.name',
  drawerSideUpper: 'part.drawerSideUpper.name',
  drawerFrontUpper: 'part.drawerFrontUpper.name',
  drawerBackUpper: 'part.drawerBackUpper.name',
  drawerBottomLower: 'part.drawerBottomLower.name',
  drawerBottomUpper: 'part.drawerBottomUpper.name',
  batten: 'part.batten.name',
};

interface PartsInput {
  geometry: Geometry;
  cabinet: Cabinet;
  battens: boolean;
  t: Translator;
}

function buildParts({ geometry, cabinet, battens, t }: PartsInput) {
  const { formatNumber } = t;
  const { backPanelInnerAt, bevelAngle, hasTop, slope } = geometry;
  const { lowerDrawer, upperDrawer } = cabinet;
  const plywood18 = t('material.plywood', { thickness: THICKNESS });
  const plywood9 = t('material.plywood', { thickness: THICKNESS_9 });

  // Side wall of the cabinet as (depth, distance from the top edge).
  const sideWallOutline: Polygon = [
    [0, 0],
    [backPanelInnerAt(cabinet.height), 0],
    [backPanelInnerAt(0), cabinet.height],
    [0, cabinet.height],
  ];
  const backPanelLength = cabinet.height * Math.hypot(1, slope);
  // Remark with the groove dimensions for the drawer sides and fronts.
  const groove = (key: MessageKey) => t(key, { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET });
  // The bottom runs GROOVE_DEPTH into the groove of the sides, the drawer front and the drawer back panel.
  const bottomLength = cabinet.boxInnerWidth + 2 * GROOVE_DEPTH;
  const bottomEnds = 2 * (THICKNESS - GROOVE_DEPTH); // front and back: panel thickness minus the groove
  const panel18 = (fields: PanelFields): NewPart => ({ thickness: THICKNESS, material: plywood18, ...fields });
  const panel9 = (fields: PanelFields): NewPart => ({ thickness: THICKNESS_9, material: plywood9, ...fields });
  const shelf = (id: 'top' | 'base', depthAtBottom: number, depthAtTop: number) =>
    panel18({
      id,
      name: t(NAME_KEYS[id]),
      quantity: 1,
      length: cabinet.innerWidth,
      width: Math.round(depthAtBottom),
      note: t('part.bevelNote', { bevel: formatNumber(bevelAngle), depth: Math.round(depthAtTop) }),
    });
  const drawerParts = (drawer: Drawer, suffix: Suffix) => {
    const sideId = `drawerSide${suffix}` as const;
    const frontId = `drawerFront${suffix}` as const;
    const backId = `drawerBack${suffix}` as const;
    return [
      panel18({
        id: sideId,
        // Two sloped sides fit as a pair in one rectangle; a rectangular side does not need that.
        ...(drawer.isSloped && suffix === 'Upper' ? { pairEdge: [2, 3] as [number, number] } : {}),
        name: t(NAME_KEYS[sideId]),
        quantity: 2,
        length: drawer.depth,
        width: drawer.height,
        outline: drawerSideOutline(drawer),
        note: groove(drawer.isSloped ? 'part.drawerSide.note' : 'part.drawerSide.noteRectangle'),
      }),
      panel18({
        id: frontId,
        name: t(NAME_KEYS[frontId]),
        quantity: 1,
        length: cabinet.boxInnerWidth,
        width: drawer.height,
        note: groove('part.drawerFront.note'),
      }),
      panel18({
        id: backId,
        name: t(NAME_KEYS[backId]),
        quantity: 1,
        length: cabinet.boxInnerWidth,
        width: drawer.backHeight,
        note: groove('part.drawerBack.note'),
      }),
    ];
  };
  const drawerBottom = (drawer: Drawer, suffix: Suffix) => {
    const id = `drawerBottom${suffix}` as const;
    return panel9({
      id,
      name: t(NAME_KEYS[id]),
      quantity: 1,
      length: bottomLength,
      width: drawer.depth - bottomEnds,
      note: t('part.drawerBottom.note'),
    });
  };
  const frontPanel = (frontPanelDimensions: FrontPanel, suffix: Suffix): NewPart => {
    const id = `frontPanel${suffix}` as const;
    return {
      id,
      name: t(NAME_KEYS[id]),
      quantity: 1,
      length: cabinet.width,
      width: frontPanelDimensions.height,
      thickness: FRONT_THICKNESS,
      material: t('material.plywood', { thickness: FRONT_THICKNESS }),
      note: t('part.frontPanel.note'),
    };
  };

  // Lower drawer sides are deliberately not paired: for the default dimensions pairing does not save a sheet
  // (3 sheets of 18 mm, last sheet 28% instead of 19%) and it needs an extra diagonal saw cut.
  const newParts: NewPart[] = [
    panel18({
      id: 'sideWall',
      pairEdge: [1, 2], // two pieces from one rectangle: saw line = edge from point 1 to point 2
      name: t(NAME_KEYS.sideWall),
      quantity: 2,
      length: Math.round(backPanelInnerAt(0)),
      width: cabinet.height,
      outline: sideWallOutline,
      note: t('part.sideWall.note', {
        sideDepthLower: Math.round(backPanelInnerAt(0)),
        sideDepthUpper: Math.round(backPanelInnerAt(cabinet.height)),
        cabinetHeight: cabinet.height,
      }),
    }),
    ...(hasTop ? [shelf('top', backPanelInnerAt(cabinet.height - THICKNESS), backPanelInnerAt(cabinet.height))] : []),
    shelf('base', backPanelInnerAt(0), backPanelInnerAt(THICKNESS)),
    frontPanel(cabinet.lowerFrontPanel, 'Lower'),
    frontPanel(cabinet.upperFrontPanel, 'Upper'),
    panel9({
      id: 'backPanel',
      name: t(NAME_KEYS.backPanel),
      quantity: 1, // one piece over the full width: no seam without support behind it
      length: cabinet.width,
      width: Math.ceil(backPanelLength / DIMENSION_STEP) * DIMENSION_STEP,
      note: t('part.backPanel.note'),
    }),
    ...drawerParts(lowerDrawer, 'Lower'),
    ...drawerParts(upperDrawer, 'Upper'),
    drawerBottom(lowerDrawer, 'Lower'),
    drawerBottom(upperDrawer, 'Upper'),
    ...(battens
      ? [
          panel18({
            id: 'batten',
            name: t(NAME_KEYS.batten),
            quantity: lowerDrawer.battenPositions.length + upperDrawer.battenPositions.length,
            length: cabinet.boxInnerWidth,
            width: BATTEN_HEIGHT,
            note: t('part.batten.note', {
              lowerCount: lowerDrawer.battenPositions.length,
              upperCount: upperDrawer.battenPositions.length,
            }),
          }),
        ]
      : []),
  ];
  const parts: Part[] = newParts.map((part, index) => ({
    ...part,
    grain: FREE_GRAIN_IDS.has(part.id) ? 'free' : 'length',
    number: index + 1, // sequence number on drawings and lists
  }));
  return { parts, sideWallOutline, backPanelLength };
}

export { buildParts };
