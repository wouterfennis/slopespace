import { fitIsometric, rectangleYZ, explodedView, legend } from '../svg.ts';
import {
  THICKNESS,
  THICKNESS_9,
  GROOVE_DEPTH,
  GROOVE_OFFSET,
  BOTTOM_RISE,
  FRONT_THICKNESS,
  BATTEN_HEIGHT,
  SCREWS_PER_BATTEN,
  FRONT_PANEL_SCREWS,
} from '../constants.ts';
import { COLORS } from '../page.ts';
import { hardwareParams } from '../hardware.ts';
import type { ExplodedItem, Svg } from '../svg.ts';
import type { Drawer, FrontPanel, PageContext, PartId } from '../types.ts';

export default function drawExplodedDrawers({ model, addPage, t }: PageContext) {
  const { cabinet, drawerSideProfile, numberOf, part, hasBattens } = model;
  const hardware = hardwareParams(t.formatNumber);

  // ================= PAGE 5/6: exploded drawer =================
  // partIds: { frontPanel, side, front, back, bottom } part keys of this drawer.
  function drawerExplodedView(
    svg: Svg,
    drawer: Drawer,
    frontPanel: FrontPanel,
    partIds: Record<'frontPanel' | 'side' | 'front' | 'back' | 'bottom', PartId>,
  ) {
    const project = fitIsometric(
      [
        [-250, -470, -280],
        [cabinet.boxWidth + 250, drawer.depth + 200, drawer.height + 20],
      ],
      60,
      150,
      880,
      800,
    );
    const boxWidth = cabinet.boxWidth;
    const depth = drawer.depth;
    const sideProfile = drawerSideProfile(drawer);
    const frontPanelBottom = frontPanel.bottom - drawer.bottom; // relative to the underside of the box
    const betweenSides: [number, number] = [THICKNESS, boxWidth - THICKNESS];
    const items: ExplodedItem[] = [
      {
        number: numberOf(partIds.bottom),
        x: [THICKNESS - GROOVE_DEPTH, boxWidth - THICKNESS + GROOVE_DEPTH],
        outline: rectangleYZ(THICKNESS - GROOVE_DEPTH, GROOVE_OFFSET, depth - THICKNESS + GROOVE_DEPTH, BOTTOM_RISE),
        offset: [0, 0, -260],
        color: COLORS.plywoodDark,
      },
      ...drawer.battenPositions.map((position): ExplodedItem => ({
        number: numberOf('batten'),
        x: betweenSides,
        outline: rectangleYZ(
          position - THICKNESS / 2,
          BOTTOM_RISE,
          position + THICKNESS / 2,
          BOTTOM_RISE + BATTEN_HEIGHT,
        ),
        offset: [0, 0, -120],
        color: COLORS.plywoodDark,
      })),
      {
        number: numberOf(partIds.side),
        x: [0, THICKNESS],
        outline: sideProfile,
        offset: [-220, 0, 0],
        color: COLORS.plywood,
      },
      {
        number: numberOf(partIds.side),
        x: [boxWidth - THICKNESS, boxWidth],
        outline: sideProfile,
        offset: [220, 0, 0],
        color: COLORS.plywood,
      },
      {
        number: numberOf(partIds.front),
        x: betweenSides,
        outline: rectangleYZ(0, 0, THICKNESS, drawer.height),
        offset: [0, -170, 0],
        color: COLORS.plywood,
      },
      {
        number: numberOf(partIds.back),
        x: betweenSides,
        outline: rectangleYZ(depth - THICKNESS, 0, depth, drawer.backHeight),
        offset: [0, 170, 0],
        color: COLORS.plywood,
      },
      {
        number: numberOf(partIds.frontPanel),
        // the front panel is as wide as the cabinet: it sticks out past the box by the side wall and the slide
        x: [-(THICKNESS + cabinet.slideClearance), boxWidth + THICKNESS + cabinet.slideClearance],
        outline: rectangleYZ(-FRONT_THICKNESS, frontPanelBottom, 0, frontPanelBottom + frontPanel.height),
        offset: [0, -420, 0],
        color: COLORS.front,
      },
    ];
    explodedView(svg, project, items);
    legend(
      svg,
      960,
      180,
      [
        partIds.frontPanel,
        partIds.side,
        partIds.front,
        partIds.back,
        partIds.bottom,
        ...(hasBattens ? (['batten'] as const) : []),
      ],
      part,
      t,
    );
    [
      t('explodedDrawers.corners1', hardware),
      t('explodedDrawers.corners2', hardware),
      t('explodedDrawers.groove', { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET }),
      t('explodedDrawers.bottom', { thickness: THICKNESS_9 }),
      ...(hasBattens ? [t('explodedDrawers.battens', { screwsPerBatten: SCREWS_PER_BATTEN })] : []),
      t('explodedDrawers.front', { ...hardware, screws: FRONT_PANEL_SCREWS }),
      ...(drawer.isSloped ? [t('explodedDrawers.back', { backHeight: drawer.backHeight })] : []),
    ].forEach((line, index) => svg.text(960, 390 + index * 22, line, { anchor: 'start', size: 13, halo: false }));
  }
  addPage(t('explodedDrawers.titleLower'), t('scale.isometric3'), (svg) =>
    drawerExplodedView(svg, cabinet.lowerDrawer, cabinet.lowerFrontPanel, {
      frontPanel: 'frontPanelLower',
      side: 'drawerSideLower',
      front: 'drawerFrontLower',
      back: 'drawerBackLower',
      bottom: 'drawerBottomLower',
    }),
  );
  addPage(t('explodedDrawers.titleUpper'), t('scale.isometric3'), (svg) =>
    drawerExplodedView(svg, cabinet.upperDrawer, cabinet.upperFrontPanel, {
      frontPanel: 'frontPanelUpper',
      side: 'drawerSideUpper',
      front: 'drawerFrontUpper',
      back: 'drawerBackUpper',
      bottom: 'drawerBottomUpper',
    }),
  );
}
