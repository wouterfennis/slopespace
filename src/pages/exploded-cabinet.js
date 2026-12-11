'use strict';
const { fitIsometric, explodedView, legend } = require('../svg');
const { COLORS } = require('../page');
const { THICKNESS, SCREW_PITCH } = require('../constants');
const { hardwareParams } = require('../hardware');

const EXPLODE_DISTANCE = 200; // how far the panels are moved out
const BACK_PANEL_DISTANCE = 260;

module.exports = function ({ model, addPage, t }) {
  const { formatNumber } = t;
  const hardware = hardwareParams(formatNumber);
  const {
    bevelAngle,
    slope,
    backPanelOuterAt,
    backPanelInnerAt,
    cabinet,
    sideWallProfile,
    jointHeights,
    jointScrewsAt,
    numberOf,
    part,
    hasTop,
  } = model;

  addPage(t('explodedCabinet.title'), t('scale.isometric3'), (svg) => {
    const project = fitIsometric(
      [
        [-EXPLODE_DISTANCE, 0, -EXPLODE_DISTANCE],
        [cabinet.width + EXPLODE_DISTANCE, Math.max(900, backPanelOuterAt(0) + 120), cabinet.height + EXPLODE_DISTANCE],
      ],
      60,
      150,
      880,
      800,
    );
    // Direction perpendicular to the back panel (outwards), in (y, z).
    const backPanelNormal = [1 / Math.hypot(1, slope), slope / Math.hypot(1, slope)];
    const shelf = (bottom, top) => [
      [0, bottom],
      [backPanelInnerAt(bottom), bottom],
      [backPanelInnerAt(top), top],
      [0, top],
    ];
    const backPanelOutline = [
      [backPanelInnerAt(0), 0],
      [backPanelOuterAt(0), 0],
      [backPanelOuterAt(cabinet.height), cabinet.height],
      [backPanelInnerAt(cabinet.height), cabinet.height],
    ];
    const betweenSides = [THICKNESS, cabinet.width - THICKNESS];
    explodedView(svg, project, [
      {
        number: numberOf('sideWall'),
        x: [0, THICKNESS],
        outline: sideWallProfile,
        offset: [-EXPLODE_DISTANCE, 0, 0],
        color: COLORS.plywood,
      },
      {
        number: numberOf('sideWall'),
        x: [cabinet.width - THICKNESS, cabinet.width],
        outline: sideWallProfile,
        offset: [EXPLODE_DISTANCE, 0, 0],
        color: COLORS.plywood,
      },
      {
        number: numberOf('base'),
        x: betweenSides,
        outline: shelf(0, THICKNESS),
        offset: [0, 0, -EXPLODE_DISTANCE],
        color: COLORS.plywoodDark,
      },
      {
        number: numberOf('divider'),
        x: betweenSides,
        outline: shelf(cabinet.dividerBottom, cabinet.dividerTop),
        color: COLORS.plywoodDark,
      },
      ...(hasTop
        ? [
            {
              number: numberOf('top'),
              x: betweenSides,
              outline: shelf(cabinet.height - THICKNESS, cabinet.height),
              offset: [0, 0, EXPLODE_DISTANCE],
              color: COLORS.plywoodDark,
            },
          ]
        : []),
      ...[
        [0, cabinet.width / 2, -20],
        [cabinet.width / 2, cabinet.width, 20],
      ].map(([from, to, sideways]) => ({
        number: numberOf('backPanel'),
        x: [from, to],
        outline: backPanelOutline,
        offset: [sideways, BACK_PANEL_DISTANCE * backPanelNormal[0], BACK_PANEL_DISTANCE * backPanelNormal[1]],
        color: COLORS.back,
      })),
    ]);
    svg.text(
      60,
      110,
      t('explodedCabinet.assembly', {
        lowerCompartment: cabinet.lowerCompartment,
        upperCompartment: cabinet.upperCompartment,
      }),
      { anchor: 'start', size: 14, halo: false },
    );
    legend(svg, 960, 180, ['sideWall', ...(hasTop ? ['top'] : []), 'base', 'divider', 'backPanel'], part, t);
    // Screws per corner: base, divider and (if any) top, e.g. "5, 3 and 2".
    const screwCounts = jointHeights.map((height) => jointScrewsAt(height).length);
    const screwCountsText = screwCounts.slice(0, -1).join(', ') + ' ' + t('common.and') + ' ' + screwCounts.at(-1);
    [
      t('explodedCabinet.joints1', hardware),
      t(hasTop ? 'explodedCabinet.joints2' : 'explodedCabinet.joints2NoTop'),
      t('explodedCabinet.joints3', { screwCounts: screwCountsText }),
      t(hasTop ? 'explodedCabinet.bevel1' : 'explodedCabinet.bevel1NoTop', { bevel: formatNumber(bevelAngle) }),
      t('explodedCabinet.bevel2'),
      t('explodedCabinet.backPanel', { ...hardware, screwPitch: SCREW_PITCH }),
    ].forEach((line, index) => svg.text(960, 360 + index * 22, line, { anchor: 'start', size: 13, halo: false }));
  });
};
