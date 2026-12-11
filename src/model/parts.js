'use strict';
// The parts to cut, in drawing order. Every part has a key (id); its number follows the order.
const {
  THICKNESS,
  THICKNESS_9,
  FRONT_THICKNESS,
  GROOVE_DEPTH,
  GROOVE_OFFSET,
  DIMENSION_STEP,
  BATTEN_HEIGHT,
} = require('../constants');
const { drawerSideOutline } = require('./cabinet');

// Parts that are out of sight or where the grain does not matter may be rotated on the sheet. All other parts have
// their grain along the length of the sheet.
const FREE_GRAIN_IDS = [
  'backPanel',
  'drawerFrontLower',
  'drawerBackLower',
  'drawerFrontUpper',
  'drawerBackUpper',
  'drawerBottomLower',
  'drawerBottomUpper',
  'batten',
];

// Translation key of the name of every part (kept literal so the i18n test can find them).
const NAME_KEYS = {
  sideWall: 'part.sideWall.name',
  top: 'part.top.name',
  base: 'part.base.name',
  divider: 'part.divider.name',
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

function buildParts({ geometry, cabinet, battens, t }) {
  const { formatNumber } = t;
  const { backPanelInnerAt, bevelAngle, hasTop, slope } = geometry;
  const { lowerDrawer, upperDrawer } = cabinet;
  const plywood18 = t('material.plywood', { thickness: THICKNESS });
  const plywood9 = t('material.plywood', { thickness: THICKNESS_9 });

  // Side wall of the cabinet as (depth, distance from the top edge).
  const sideWallOutline = [
    [0, 0],
    [backPanelInnerAt(cabinet.height), 0],
    [backPanelInnerAt(0), cabinet.height],
    [0, cabinet.height],
  ];
  const backPanelLength = cabinet.height * Math.hypot(1, slope);
  // Remark with the groove dimensions for the drawer sides and fronts.
  const groove = (key) => t(key, { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET });
  // The bottom runs GROOVE_DEPTH into the groove of the sides, the drawer front and the drawer back panel.
  const bottomLength = cabinet.boxInnerWidth + 2 * GROOVE_DEPTH;
  const bottomEnds = 2 * (THICKNESS - GROOVE_DEPTH); // front and back: panel thickness minus the groove
  const panel18 = (fields) => ({ thickness: THICKNESS, material: plywood18, ...fields });
  const panel9 = (fields) => ({ thickness: THICKNESS_9, material: plywood9, ...fields });
  const shelf = (id, depthAtBottom, depthAtTop) =>
    panel18({
      id,
      name: t(NAME_KEYS[id]),
      quantity: 1,
      length: cabinet.innerWidth,
      width: Math.round(depthAtBottom),
      note: t('part.bevelNote', { bevel: formatNumber(bevelAngle), depth: Math.round(depthAtTop) }),
    });
  const drawerParts = (drawer, suffix) => [
    panel18({
      id: 'drawerSide' + suffix,
      // Two sloped sides fit as a pair in one rectangle; a rectangular side does not need that.
      ...(drawer.isSloped && suffix === 'Upper' ? { pairEdge: [2, 3] } : {}),
      name: t(NAME_KEYS['drawerSide' + suffix]),
      quantity: 2,
      length: drawer.depth,
      width: drawer.height,
      outline: drawerSideOutline(drawer),
      note: groove(drawer.isSloped ? 'part.drawerSide.note' : 'part.drawerSide.noteRectangle'),
    }),
    panel18({
      id: 'drawerFront' + suffix,
      name: t(NAME_KEYS['drawerFront' + suffix]),
      quantity: 1,
      length: cabinet.boxInnerWidth,
      width: drawer.height,
      note: groove('part.drawerFront.note'),
    }),
    panel18({
      id: 'drawerBack' + suffix,
      name: t(NAME_KEYS['drawerBack' + suffix]),
      quantity: 1,
      length: cabinet.boxInnerWidth,
      width: drawer.backHeight,
      note: groove('part.drawerBack.note'),
    }),
  ];
  const drawerBottom = (drawer, suffix) =>
    panel9({
      id: 'drawerBottom' + suffix,
      name: t(NAME_KEYS['drawerBottom' + suffix]),
      quantity: 1,
      length: bottomLength,
      width: drawer.depth - bottomEnds,
      note: t('part.drawerBottom.note'),
    });
  const frontPanel = (frontPanelDimensions, suffix) => ({
    id: 'frontPanel' + suffix,
    name: t(NAME_KEYS['frontPanel' + suffix]),
    quantity: 1,
    length: cabinet.width,
    width: frontPanelDimensions.height,
    thickness: FRONT_THICKNESS,
    material: t('material.plywood', { thickness: FRONT_THICKNESS }),
    note: t('part.frontPanel.note'),
  });

  // Lower drawer sides are deliberately not paired: for the default dimensions pairing does not save a sheet
  // (3 sheets of 18 mm, last sheet 28% instead of 19%) and it needs an extra diagonal saw cut.
  const parts = [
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
    shelf('divider', backPanelInnerAt(cabinet.dividerBottom), backPanelInnerAt(cabinet.dividerTop)),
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
  parts.forEach((part, index) => {
    part.grain = FREE_GRAIN_IDS.includes(part.id) ? 'free' : 'length';
    part.number = index + 1; // sequence number on drawings and lists
  });
  return { parts, sideWallOutline, backPanelLength };
}

module.exports = { buildParts };
