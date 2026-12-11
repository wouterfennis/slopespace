'use strict';
const { dimension } = require('../svg');
const {
  THICKNESS,
  FRONT_THICKNESS,
  HANDLE_SPACING,
  HANDLE_LENGTH,
  GAP,
  HEIGHT_CLEARANCE,
  SIDE_CLEARANCE,
  BACK_PANEL_CLEARANCE,
} = require('../constants');
const { COLORS } = require('../page');

const SECTION_HEIGHT = 75; // height of the horizontal section (through the lower drawer)
const HANDLE_DRAWN_HEIGHT = 12;

module.exports = function ({ settings, model, addPage, t }) {
  const { formatNumber } = t;
  const { installation, flatDepth } = settings;
  const { backPanelHorizontalThickness, roofAngle, space, ceilingDepthAt, backPanelInnerAt, cabinet, hasTop } = model;
  const { lowerFrontPanel, upperFrontPanel, handleCentres } = cabinet;

  // ================= PAGE 2: front + plan =================
  addPage(t('views.title'), '1:2,2', (svg) => {
    const scale = Math.min(0.45, 780 / (space.right - space.left), 700 / (installation.height + installation.depth)),
      originX = 150,
      originY = 80;
    const toX = (x) => originX + (x - space.left) * scale,
      toZ = (z) => originY + (space.ceiling - z) * scale;
    svg.text(originX, originY - 38, t('views.front.heading'), {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    svg.rect(
      toX(space.left),
      toZ(space.ceiling),
      (space.right - space.left) * scale,
      (space.ceiling - space.floor) * scale,
      {
        dash: '8,5',
        stroke: '#888',
      },
    );
    svg.rect(toX(0), toZ(cabinet.height), cabinet.width * scale, cabinet.height * scale, {
      strokeWidth: 0.8,
      stroke: '#999',
    });
    [lowerFrontPanel, upperFrontPanel].forEach((panel) => {
      svg.rect(toX(0), toZ(panel.bottom + panel.height), cabinet.width * scale, panel.height * scale, {
        fill: COLORS.front,
        strokeWidth: 1.4,
      });
      const centreZ = panel.bottom + panel.height / 2;
      handleCentres.forEach((centreX) => {
        svg.rect(
          toX(centreX - HANDLE_LENGTH / 2),
          toZ(centreZ + HANDLE_DRAWN_HEIGHT / 2),
          HANDLE_LENGTH * scale,
          HANDLE_DRAWN_HEIGHT * scale,
          { fill: '#8d949b', strokeWidth: 0.8 },
        );
        [-HANDLE_SPACING / 2, HANDLE_SPACING / 2].forEach((postOffset) =>
          svg.circle(toX(centreX + postOffset), toZ(centreZ), 2.2, { fill: '#333' }),
        );
      });
    });
    dimension(svg, toX(0), toZ(lowerFrontPanel.height), toX(0), toZ(0), 30, String(lowerFrontPanel.height));
    dimension(
      svg,
      toX(0),
      toZ(cabinet.height),
      toX(0),
      toZ(upperFrontPanel.bottom),
      30,
      String(upperFrontPanel.height),
    );
    dimension(
      svg,
      toX(0),
      toZ(cabinet.height),
      toX(0),
      toZ(0),
      62,
      t('views.dim.cabinetHeight', { cabinetHeight: cabinet.height }),
    );
    dimension(
      svg,
      toX(space.left),
      toZ(space.ceiling),
      toX(space.left),
      toZ(space.floor),
      94,
      t('views.dim.roomHeight', { roomHeight: installation.height }),
    );
    dimension(
      svg,
      toX(0),
      toZ(0),
      toX(cabinet.width),
      toZ(0),
      28,
      t('views.dim.cabinetWidth', { cabinetWidth: cabinet.width }),
    );
    dimension(
      svg,
      toX(space.left),
      toZ(space.floor),
      toX(space.right),
      toZ(space.floor),
      56,
      t('views.dim.roomWidth', { roomWidth: installation.width }),
    );
    dimension(
      svg,
      toX(0),
      toZ(cabinet.height),
      toX(handleCentres[0]),
      toZ(cabinet.height),
      -26,
      formatNumber(cabinet.width / 4),
    );
    dimension(
      svg,
      toX(handleCentres[0]),
      toZ(cabinet.height),
      toX(handleCentres[1]),
      toZ(cabinet.height),
      -26,
      formatNumber(cabinet.width / 2),
    );
    dimension(
      svg,
      toX(handleCentres[1]),
      toZ(cabinet.height),
      toX(cabinet.width),
      toZ(cabinet.height),
      -26,
      formatNumber(cabinet.width / 4),
    );
    dimension(
      svg,
      toX(cabinet.width),
      toZ(lowerFrontPanel.height / 2),
      toX(cabinet.width),
      toZ(0),
      -22,
      formatNumber(lowerFrontPanel.height / 2),
    );
    dimension(
      svg,
      toX(cabinet.width),
      toZ(upperFrontPanel.bottom + upperFrontPanel.height / 2),
      toX(cabinet.width),
      toZ(upperFrontPanel.bottom),
      -22,
      formatNumber(upperFrontPanel.height / 2),
    );
    svg.text(toX(cabinet.width / 2), toZ(lowerFrontPanel.height / 2) + 30, t('views.label.lowerDrawer'), {
      size: 14,
      halo: false,
    });
    svg.text(
      toX(cabinet.width / 2),
      toZ(upperFrontPanel.bottom + upperFrontPanel.height / 2) + 30,
      t('views.label.upperDrawer'),
      { size: 14, halo: false },
    );
    svg.text(toX(cabinet.width) + 12, toZ(lowerFrontPanel.height) - 4, t('views.label.gap', { gap: GAP }), {
      anchor: 'start',
      size: 11,
      halo: false,
    });

    // Horizontal section through the lower drawer.
    const sectionTop = originY + (space.ceiling - space.floor) * scale + 135,
      toY = (y) => sectionTop + (y + FRONT_THICKNESS) * scale;
    svg.text(originX, sectionTop - 34, t('views.section.heading', { sectionHeight: SECTION_HEIGHT }), {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    const sideDepth = backPanelInnerAt(SECTION_HEIGHT),
      roomDepth = ceilingDepthAt(SECTION_HEIGHT);
    svg.rect(
      toX(space.left),
      toY(-FRONT_THICKNESS),
      (space.right - space.left) * scale,
      (roomDepth + FRONT_THICKNESS) * scale,
      {
        dash: '8,5',
        stroke: '#888',
      },
    );
    const hatched = { fill: 'url(#hatch)', strokeWidth: 1 };
    svg.rect(toX(0), toY(0), THICKNESS * scale, sideDepth * scale, hatched);
    svg.rect(toX(cabinet.width - THICKNESS), toY(0), THICKNESS * scale, sideDepth * scale, hatched);
    svg.rect(toX(0), toY(sideDepth), cabinet.width * scale, backPanelHorizontalThickness * scale, hatched);
    svg.rect(toX(0), toY(-FRONT_THICKNESS), cabinet.width * scale, FRONT_THICKNESS * scale, {
      fill: COLORS.front,
      strokeWidth: 1,
    });
    const drawer = cabinet.lowerDrawer,
      boxLeft = THICKNESS + cabinet.slideClearance;
    svg.rect(toX(boxLeft), toY(0), THICKNESS * scale, drawer.depth * scale, hatched);
    svg.rect(toX(boxLeft + cabinet.boxWidth - THICKNESS), toY(0), THICKNESS * scale, drawer.depth * scale, hatched);
    svg.rect(toX(boxLeft + THICKNESS), toY(0), cabinet.boxInnerWidth * scale, THICKNESS * scale, hatched);
    svg.rect(
      toX(boxLeft + THICKNESS),
      toY(drawer.depth - THICKNESS),
      cabinet.boxInnerWidth * scale,
      THICKNESS * scale,
      hatched,
    );
    const slideStyle = { fill: '#999', strokeWidth: 0.6 };
    svg.rect(toX(THICKNESS), toY(0), cabinet.slideClearance * scale, drawer.depth * scale, slideStyle);
    svg.rect(
      toX(cabinet.width - THICKNESS - cabinet.slideClearance),
      toY(0),
      cabinet.slideClearance * scale,
      drawer.depth * scale,
      slideStyle,
    );
    svg.text(
      toX(cabinet.width / 2),
      toY(300),
      t('views.label.lowerBox', { innerBoxWidth: cabinet.boxInnerWidth, innerBoxDepth: drawer.depth - 2 * THICKNESS }),
      { size: 14, halo: false },
    );
    const dimensionsY = toY(roomDepth);
    dimension(svg, toX(0), dimensionsY, toX(cabinet.width), dimensionsY, 22, String(cabinet.width));
    dimension(
      svg,
      toX(THICKNESS),
      dimensionsY,
      toX(cabinet.width - THICKNESS),
      dimensionsY,
      46,
      t('views.dim.innerWidth', { innerWidth: cabinet.innerWidth }),
    );
    dimension(
      svg,
      toX(boxLeft),
      dimensionsY,
      toX(boxLeft + cabinet.boxWidth),
      dimensionsY,
      70,
      t('views.dim.boxWidth', { boxWidth: cabinet.boxWidth, clearance: formatNumber(cabinet.slideClearance) }),
    );
    dimension(svg, toX(space.left), dimensionsY, toX(space.right), dimensionsY, 94, String(installation.width));
    const dimensionsX = toX(space.right);
    dimension(
      svg,
      dimensionsX,
      toY(0),
      dimensionsX,
      toY(drawer.depth),
      -22,
      t('views.dim.boxDepth', { boxDepth: drawer.depth }),
    );
    dimension(
      svg,
      dimensionsX,
      toY(0),
      dimensionsX,
      toY(sideDepth),
      -50,
      t('views.dim.sideDepth', { sideDepth: formatNumber(sideDepth) }),
    );
    dimension(
      svg,
      dimensionsX,
      toY(-FRONT_THICKNESS),
      dimensionsX,
      toY(roomDepth),
      -78,
      t('views.dim.roomDepthHere', { roomDepthHere: formatNumber(roomDepth + FRONT_THICKNESS) }),
    );
    // "18+288+18+356+18": the panels and compartments that make up the cabinet height.
    const heightBuildUp = [
      THICKNESS,
      cabinet.lowerCompartment,
      THICKNESS,
      cabinet.upperCompartment,
      ...(hasTop ? [THICKNESS] : []),
    ].join('+');
    const notes = [
      t('views.notes.heading'),
      t('views.notes.width', {
        roomWidth: installation.width,
        sideClearance: SIDE_CLEARANCE,
        cabinetWidth: cabinet.width,
      }),
      t('views.notes.innerWidth', {
        cabinetWidth: cabinet.width,
        thickness: THICKNESS,
        innerWidth: cabinet.innerWidth,
      }),
      t('views.notes.boxWidth', {
        innerWidth: cabinet.innerWidth,
        clearanceRaw: cabinet.slideClearance,
        clearance: formatNumber(cabinet.slideClearance),
        boxWidth: cabinet.boxWidth,
      }),
      // Without a flat ceiling the cabinet can be lower than the room: it stops where the back panel reaches the front.
      t(cabinet.height < installation.height - HEIGHT_CLEARANCE ? 'views.notes.heightRoof' : 'views.notes.height', {
        roomHeight: installation.height,
        heightClearance: HEIGHT_CLEARANCE,
        cabinetHeight: cabinet.height,
        heightBuildUp,
      }),
      t(hasTop ? 'views.notes.ceiling' : 'views.notes.ceilingNoFlat', {
        flatDepth,
        angle: formatNumber(roofAngle),
        roomDepth: installation.depth,
      }),
      t('views.notes.backPanel', {
        backPanelClearance: BACK_PANEL_CLEARANCE,
        backPanelThickness: backPanelHorizontalThickness,
      }),
      t('views.notes.sideWalls', {
        sideDepthLower: Math.round(backPanelInnerAt(0)),
        sideDepthUpper: Math.round(backPanelInnerAt(cabinet.height)),
      }),
      t('views.notes.boxes', {
        lowerSlideLength: cabinet.lowerDrawer.depth,
        lowerBackHeight: cabinet.lowerDrawer.backHeight,
        upperSlideLength: cabinet.upperDrawer.depth,
        upperBackHeight: cabinet.upperDrawer.backHeight,
      }),
    ];
    notes.forEach((line, index) =>
      svg.text(960, 120 + index * 22, line, {
        anchor: 'start',
        size: index ? 14 : 15,
        weight: index ? 'normal' : 'bold',
        halo: false,
      }),
    );
  });
};
