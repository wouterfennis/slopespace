import { fitIsometric, rectangleYZ, prism, explodedView } from '../svg.ts';
import type { ExplodedItem } from '../svg.ts';
import { THICKNESS, THICKNESS_9, FRONT_THICKNESS, HANDLE_SPACING, HANDLE_LENGTH, GAP } from '../constants.ts';
import { COLORS } from '../page.ts';
import type { FrontPanel, PageContext } from '../types.ts';

const HANDLE_COLOR = '#8d949b';
const HANDLE_BAR_DEPTH = 10; // drawn thickness of the handle bar and its posts
const HANDLE_POST_LENGTH = 18; // drawn distance between the handle bar and the front panel

export default function drawOverview({ settings, model, addPage, t }: PageContext) {
  const { formatNumber } = t;
  const { installation, flatDepth } = settings;
  const { roofAngle, space, backPanelOuterAt, backPanelInnerAt, hasTop } = model.geometry;
  const { cabinet, sideWallProfile } = model;

  // ================= PAGE 1: overview =================
  addPage(t('overview.title'), t('scale.isometric7'), (svg) => {
    const project = fitIsometric(
      [
        [space.left, -FRONT_THICKNESS, space.floor],
        [space.right, space.depthAtFloor, space.ceiling],
      ],
      190,
      170,
      1020,
      560,
    );
    // ceiling profile of the installation space on the right side face (dotted)
    const ceilingProfile = [
      [-FRONT_THICKNESS, space.floor],
      [space.depthAtFloor, space.floor],
      [space.depthAtCeiling, space.ceiling],
      [-FRONT_THICKNESS, space.ceiling],
    ].map((point) => project(space.right, point[0], point[1]));
    svg.polygon(ceilingProfile, { dash: '8,5', stroke: '#888', strokeWidth: 1 });
    const frontPanel = (panel: FrontPanel) =>
      rectangleYZ(-FRONT_THICKNESS, panel.bottom, 0, panel.bottom + panel.height);
    explodedView(
      svg,
      project,
      [
        { x: [0, THICKNESS], outline: sideWallProfile, color: COLORS.back },
        { x: [cabinet.width - THICKNESS, cabinet.width], outline: sideWallProfile, color: COLORS.back },
        ...(hasTop
          ? [
              {
                x: [THICKNESS, cabinet.width - THICKNESS],
                outline: [
                  [0, cabinet.height - THICKNESS],
                  [backPanelInnerAt(cabinet.height - THICKNESS), cabinet.height - THICKNESS],
                  [backPanelInnerAt(cabinet.height), cabinet.height],
                  [0, cabinet.height],
                ],
                color: COLORS.back,
              } satisfies ExplodedItem,
            ]
          : []),
        {
          x: [0, cabinet.width],
          outline: [
            [backPanelInnerAt(0), 0],
            [backPanelOuterAt(0), 0],
            [backPanelOuterAt(cabinet.height), cabinet.height],
            [backPanelInnerAt(cabinet.height), cabinet.height],
          ],
          color: COLORS.back,
        },
        { x: [0, cabinet.width], outline: frontPanel(cabinet.lowerFrontPanel), color: COLORS.front },
        { x: [0, cabinet.width], outline: frontPanel(cabinet.upperFrontPanel), color: COLORS.front },
      ],
      false,
    );
    // Handle bars: a bar in front of each front panel on two posts.
    const barFront = -FRONT_THICKNESS - HANDLE_POST_LENGTH - HANDLE_BAR_DEPTH;
    const barBack = -FRONT_THICKNESS - HANDLE_POST_LENGTH;
    [cabinet.lowerFrontPanel, cabinet.upperFrontPanel].forEach((panel) => {
      const centreZ = panel.bottom + panel.height / 2;
      const halfBar = HANDLE_BAR_DEPTH / 2;
      cabinet.handleCentres.forEach((centreX) => {
        prism(
          svg,
          project,
          centreX - HANDLE_LENGTH / 2,
          centreX + HANDLE_LENGTH / 2,
          rectangleYZ(barFront, centreZ - halfBar, barBack, centreZ + halfBar),
          HANDLE_COLOR,
          { strokeWidth: 0.6 },
        );
        [-HANDLE_SPACING / 2, HANDLE_SPACING / 2].forEach((postOffset) =>
          prism(
            svg,
            project,
            centreX + postOffset - halfBar,
            centreX + postOffset + halfBar,
            rectangleYZ(barBack, centreZ - halfBar, -FRONT_THICKNESS, centreZ + halfBar),
            HANDLE_COLOR,
            { strokeWidth: 0.6 },
          ),
        );
      });
    });
    const { lowerFrontPanel, upperFrontPanel } = cabinet;
    svg.dimension(
      ...project(0, -FRONT_THICKNESS, 0),
      ...project(cabinet.width, -FRONT_THICKNESS, 0),
      36,
      t('overview.dim.cabinetWidth', { cabinetWidth: cabinet.width }),
    );
    svg.dimension(
      ...project(cabinet.width, -FRONT_THICKNESS, 0),
      ...project(cabinet.width, space.depthAtFloor, 0),
      36,
      t('overview.dim.roomDepth', { roomDepth: installation.depth }),
    );
    svg.dimension(
      ...project(0, -FRONT_THICKNESS, lowerFrontPanel.height),
      ...project(0, -FRONT_THICKNESS, 0),
      40,
      String(lowerFrontPanel.height),
    );
    svg.dimension(
      ...project(0, -FRONT_THICKNESS, cabinet.height),
      ...project(0, -FRONT_THICKNESS, upperFrontPanel.bottom),
      40,
      String(upperFrontPanel.height),
    );
    svg.dimension(
      ...project(0, -FRONT_THICKNESS, cabinet.height),
      ...project(0, -FRONT_THICKNESS, 0),
      85,
      String(cabinet.height),
    );
    svg.dimension(
      ...project(space.left, -FRONT_THICKNESS, space.ceiling),
      ...project(space.left, -FRONT_THICKNESS, space.floor),
      130,
      t('overview.dim.roomHeight', { roomHeight: installation.height }),
    );
    svg.text(700, 100, t('overview.heading'), {
      size: 22,
      weight: 'bold',
      halo: false,
    });
    svg.text(
      700,
      128,
      t(hasTop ? 'overview.subheading' : 'overview.subheadingNoFlat', {
        cabinetWidth: cabinet.width,
        cabinetHeight: cabinet.height,
        flatDepth,
        angle: formatNumber(roofAngle),
        roomDepth: installation.depth,
      }),
      { size: 14, halo: false },
    );
    [
      t('overview.note.cabinet', {
        thickness: THICKNESS,
        thinThickness: THICKNESS_9,
        sideDepthLower: Math.round(backPanelInnerAt(0)),
        sideDepthUpper: Math.round(backPanelInnerAt(cabinet.height)),
      }),
      t('overview.note.drawers', {
        lowerSlideLength: cabinet.lowerDrawer.depth,
        lowerCompartment: cabinet.lowerCompartment,
        upperSlideLength: cabinet.upperDrawer.depth,
        upperCompartment: cabinet.upperCompartment,
      }),
      t('overview.note.wedge', { gap: GAP }),
      t('overview.note.handles', { spacing: HANDLE_SPACING }),
    ].forEach((line, index) => svg.text(60, 920 + index * 22, line, { anchor: 'start', size: 14, halo: false }));
  });
}
