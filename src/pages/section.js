'use strict';
const { dimension } = require('../svg');
const { COLORS } = require('../page');
const {
  THICKNESS,
  THICKNESS_9,
  GROOVE_DEPTH,
  BOTTOM_RISE,
  FRONT_THICKNESS,
  SLIDE_HEIGHT,
  GAP,
  SIDE_CLEARANCE,
  BATTEN_HEIGHT,
} = require('../constants');

const SLIDE_COLOR = '#c0392b';

module.exports = function ({ settings, model, addPage, t }) {
  const { formatNumber } = t;
  const { installation, flatDepth } = settings;
  const { roofAngle, space, backPanelOuterAt, backPanelInnerAt, cabinet, drawerSideProfile, hasTop } = model;
  const { lowerDrawer, upperDrawer, lowerFrontPanel, upperFrontPanel, slideClearance } = cabinet;

  // ================= PAGE 3: side section =================
  addPage(t('section.title'), '1:1,2', (svg) => {
    const scale = Math.min(0.8, 680 / (space.depthAtFloor + FRONT_THICKNESS), 600 / (space.ceiling - space.floor)),
      originX = 60,
      originY = 150;
    const toY = (y) => originX + (y + FRONT_THICKNESS) * scale,
      toZ = (z) => originY + (space.ceiling - z) * scale;
    const toPage = (points) => points.map((point) => [toY(point[0]), toZ(point[1])]);
    const hatched = { fill: 'url(#hatch)', strokeWidth: 1 };
    svg.text(originX, 50, t('section.heading'), {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    svg.polygon(
      toPage([
        [-FRONT_THICKNESS, space.floor],
        [space.depthAtFloor, space.floor],
        [space.depthAtCeiling, space.ceiling],
        [-FRONT_THICKNESS, space.ceiling],
      ]),
      { dash: '8,5', stroke: '#888' },
    );
    svg.text(
      toY(backPanelInnerAt(250) - 30),
      toZ(250) - 50,
      t('section.label.ceiling', { angle: formatNumber(roofAngle) }),
      {
        size: 13,
        fill: '#777',
        rotation: -roofAngle,
        halo: false,
      },
    );
    // Base, divider and top in section (the back edge follows the back panel).
    [
      [0, THICKNESS],
      [cabinet.dividerBottom, cabinet.dividerTop],
      ...(hasTop ? [[cabinet.height - THICKNESS, cabinet.height]] : []),
    ].forEach(([bottom, top]) =>
      svg.polygon(
        toPage([
          [0, bottom],
          [backPanelInnerAt(bottom), bottom],
          [backPanelInnerAt(top), top],
          [0, top],
        ]),
        hatched,
      ),
    );
    svg.polygon(
      toPage([
        [backPanelInnerAt(0), 0],
        [backPanelOuterAt(0), 0],
        [backPanelOuterAt(cabinet.height), cabinet.height],
        [backPanelInnerAt(cabinet.height), cabinet.height],
      ]),
      hatched,
    );
    [lowerFrontPanel, upperFrontPanel].forEach((panel) =>
      svg.rect(toY(-FRONT_THICKNESS), toZ(panel.bottom + panel.height), FRONT_THICKNESS * scale, panel.height * scale, {
        fill: COLORS.front,
      }),
    );
    [lowerDrawer, upperDrawer].forEach((drawer) => {
      const bottom = drawer.bottom;
      // drawer bottom: in the grooves of the drawer front, the drawer back panel (and the sides)
      svg.rect(
        toY(THICKNESS - GROOVE_DEPTH),
        toZ(bottom + BOTTOM_RISE),
        (drawer.depth - 2 * (THICKNESS - GROOVE_DEPTH)) * scale,
        THICKNESS_9 * scale,
        hatched,
      );
      svg.rect(toY(0), toZ(bottom + drawer.height), THICKNESS * scale, drawer.height * scale, hatched); // drawer front
      svg.rect(
        toY(drawer.depth - THICKNESS),
        toZ(bottom + drawer.backHeight),
        THICKNESS * scale,
        drawer.backHeight * scale,
        hatched,
      ); // back
      drawer.battenPositions.forEach((position) =>
        svg.rect(
          toY(position - THICKNESS / 2),
          toZ(bottom + BOTTOM_RISE + BATTEN_HEIGHT),
          THICKNESS * scale,
          BATTEN_HEIGHT * scale,
          hatched,
        ),
      );
      svg.polygon(toPage(drawerSideProfile(drawer).map(([depth, height]) => [depth, bottom + height])), {
        stroke: '#555',
        strokeWidth: 0.8,
      });
      svg.rect(toY(0), toZ(bottom + SLIDE_HEIGHT), drawer.depth * scale, SLIDE_HEIGHT * scale, {
        dash: '5,3',
        stroke: SLIDE_COLOR,
        strokeWidth: 0.9,
      });
    });
    svg.text(toY(200), toZ(lowerDrawer.bottom + 150) + 4, t('section.label.lowerBox'), { size: 14, halo: false });
    svg.text(toY(120), toZ(upperDrawer.bottom + 220) + 4, t('section.label.upperBox'), { size: 14, halo: false });
    const slideLabel = { size: 11, fill: SLIDE_COLOR, halo: false };
    svg.text(
      toY(lowerDrawer.depth / 2),
      toZ(lowerDrawer.bottom + SLIDE_HEIGHT) + 15,
      t('section.label.lowerSlide', { lowerSlideLength: lowerDrawer.depth }),
      slideLabel,
    );
    svg.text(
      toY(upperDrawer.depth / 2),
      toZ(upperDrawer.bottom + SLIDE_HEIGHT) + 15,
      t('section.label.upperSlide', { upperSlideLength: upperDrawer.depth }),
      slideLabel,
    );
    // extension lines + dimension chain on the right
    const rightX = toY(space.depthAtFloor + FRONT_THICKNESS);
    const ceilingUnderside = hasTop ? cabinet.height - THICKNESS : cabinet.height;
    [THICKNESS, cabinet.dividerBottom, cabinet.dividerTop, ceilingUnderside].forEach((z) =>
      svg.line(toY(backPanelOuterAt(z)) + 4, toZ(z), rightX, toZ(z), { stroke: '#bbb', strokeWidth: 0.6, dash: '3,3' }),
    );
    if (hasTop) dimension(svg, rightX, toZ(cabinet.height), rightX, toZ(ceilingUnderside), -26, String(THICKNESS));
    dimension(
      svg,
      rightX,
      toZ(ceilingUnderside),
      rightX,
      toZ(cabinet.dividerTop),
      -26,
      String(cabinet.upperCompartment),
    );
    dimension(svg, rightX, toZ(cabinet.dividerTop), rightX, toZ(cabinet.dividerBottom), -26, String(THICKNESS));
    dimension(svg, rightX, toZ(cabinet.dividerBottom), rightX, toZ(THICKNESS), -26, String(cabinet.lowerCompartment));
    dimension(svg, rightX, toZ(THICKNESS), rightX, toZ(0), -26, String(THICKNESS));
    dimension(svg, rightX, toZ(cabinet.height), rightX, toZ(0), -58, String(cabinet.height));
    const leftX = toY(-FRONT_THICKNESS);
    dimension(svg, leftX, toZ(cabinet.height), leftX, toZ(upperFrontPanel.bottom), 30, String(upperFrontPanel.height));
    dimension(svg, leftX, toZ(lowerFrontPanel.height), leftX, toZ(0), 30, String(lowerFrontPanel.height));
    dimension(svg, leftX, toZ(upperFrontPanel.bottom), leftX, toZ(lowerFrontPanel.height), 30, String(GAP), {
      arrow: 4,
    });
    const floorZ = toZ(space.floor);
    dimension(
      svg,
      toY(0),
      floorZ,
      toY(lowerDrawer.depth),
      floorZ,
      24,
      t('section.dim.lowerSlide', { lowerSlideLength: lowerDrawer.depth }),
    );
    dimension(
      svg,
      toY(0),
      floorZ,
      toY(backPanelInnerAt(0)),
      floorZ,
      50,
      t('section.dim.sideBottom', { sideDepthLower: Math.round(backPanelInnerAt(0)) }),
    );
    dimension(svg, toY(-FRONT_THICKNESS), floorZ, toY(space.depthAtFloor), floorZ, 76, String(installation.depth));
    const ceilingZ = toZ(space.ceiling);
    if (hasTop)
      dimension(
        svg,
        toY(-FRONT_THICKNESS),
        ceilingZ,
        toY(space.depthAtCeiling),
        ceilingZ,
        -22,
        t('section.dim.flatCeiling', { flatDepth }),
      );
    dimension(
      svg,
      toY(0),
      ceilingZ,
      toY(backPanelInnerAt(cabinet.height)),
      ceilingZ,
      -48,
      t('section.dim.sideTop', { sideDepthUpper: Math.round(backPanelInnerAt(cabinet.height)) }),
    );
    // drawer back heights
    const backLabel = { size: 11, anchor: 'start', halo: false };
    svg.text(
      toY(upperDrawer.depth + 24),
      toZ(upperDrawer.bottom + upperDrawer.backHeight + 14),
      t('section.label.upperBack', { upperBackHeight: upperDrawer.backHeight }),
      backLabel,
    );
    svg.text(
      toY(lowerDrawer.depth + 3),
      toZ(lowerDrawer.bottom + lowerDrawer.backHeight + 14),
      t('section.label.lowerBack', { lowerBackHeight: lowerDrawer.backHeight }),
      backLabel,
    );

    // Detail A: left front corner seen from above. Drawn at a fixed scale with schematic lengths.
    const detailScale = 5,
      detailX = 960,
      detailY = 160;
    const DETAIL_WALL = 2; // drawn wall thickness
    const DETAIL_LENGTH = 100; // drawn length of the side wall and drawer side
    const DETAIL_WIDTH = 120; // drawn width of the front panel and drawer front
    const toDetailX = (x) => detailX + (x + SIDE_CLEARANCE + DETAIL_WALL) * detailScale,
      toDetailY = (y) => detailY + (y + 22) * detailScale;
    svg.text(detailX, detailY - 52, t('section.detail.heading'), {
      anchor: 'start',
      size: 15,
      weight: 'bold',
      halo: false,
    });
    const detailRect = (x0, y0, x1, y1, options) =>
      svg.rect(toDetailX(x0), toDetailY(y0), (x1 - x0) * detailScale, (y1 - y0) * detailScale, options);
    const wallInside = -SIDE_CLEARANCE;
    const drawerSideInside = THICKNESS + slideClearance;
    const drawerSideOutside = drawerSideInside + THICKNESS;
    detailRect(wallInside - DETAIL_WALL, -22, wallInside, DETAIL_LENGTH, { fill: '#bbb', strokeWidth: 0.8 });
    svg.text(toDetailX(wallInside - DETAIL_WALL / 2), toDetailY(-26), t('section.detail.wall'), {
      size: 11,
      halo: false,
    });
    detailRect(0, 0, THICKNESS, DETAIL_LENGTH, hatched);
    detailRect(THICKNESS, 0, drawerSideInside, DETAIL_LENGTH, { fill: '#aab', strokeWidth: 1 });
    detailRect(drawerSideInside, 0, drawerSideOutside, DETAIL_LENGTH, hatched);
    detailRect(drawerSideOutside, 0, DETAIL_WIDTH, THICKNESS, hatched);
    detailRect(0, -FRONT_THICKNESS, DETAIL_WIDTH, 0, { fill: COLORS.front, strokeWidth: 1.2 });
    svg.text(
      toDetailX(DETAIL_WIDTH / 2),
      toDetailY(-FRONT_THICKNESS / 2) + 4,
      t('section.detail.frontPanel', { thickness: FRONT_THICKNESS }),
      { size: 12, halo: false },
    );
    svg.text(toDetailX(85), toDetailY(THICKNESS / 2) + 4, t('section.detail.drawerFront', { thickness: THICKNESS }), {
      size: 12,
      halo: false,
    });
    svg.text(toDetailX(THICKNESS / 2), toDetailY(60), t('section.detail.sideWall'), {
      size: 12,
      rotation: -90,
      halo: false,
    });
    svg.text(toDetailX(40), toDetailY(60), t('section.detail.drawerSide'), { size: 12, rotation: -90, halo: false });
    svg.text(toDetailX(THICKNESS + slideClearance / 2), toDetailY(60), t('section.detail.slide'), {
      size: 11,
      rotation: -90,
      halo: false,
    });
    const chainY = toDetailY(DETAIL_LENGTH);
    dimension(svg, toDetailX(wallInside), chainY, toDetailX(0), chainY, 22, String(SIDE_CLEARANCE), { arrow: 4 });
    dimension(svg, toDetailX(0), chainY, toDetailX(THICKNESS), chainY, 22, String(THICKNESS));
    dimension(svg, toDetailX(THICKNESS), chainY, toDetailX(drawerSideInside), chainY, 22, String(slideClearance));
    dimension(svg, toDetailX(drawerSideInside), chainY, toDetailX(drawerSideOutside), chainY, 22, String(THICKNESS));
    dimension(
      svg,
      toDetailX(0),
      chainY,
      toDetailX(drawerSideInside),
      chainY,
      52,
      t('section.dim.cabinetToBox', { frontToBox: drawerSideInside }),
    );
    dimension(
      svg,
      toDetailX(DETAIL_WIDTH),
      toDetailY(-FRONT_THICKNESS),
      toDetailX(DETAIL_WIDTH),
      toDetailY(0),
      -22,
      String(FRONT_THICKNESS),
    );
    [
      t('section.note.clearance', { clearance: formatNumber(slideClearance) }),
      t('section.note.front'),
      t('section.note.bottom'),
    ].forEach((line, index) => svg.text(detailX, 880 + index * 22, line, { anchor: 'start', size: 13, halo: false }));
  });
};
