import { dimensionChain, callout } from '../svg.ts';
import { COLORS } from '../page.ts';
import {
  THICKNESS,
  THICKNESS_9,
  GROOVE_DEPTH,
  GROOVE_OFFSET,
  BOTTOM_RISE,
  SLIDE_HEIGHT,
  HANDLE_SPACING,
  SCREW_PITCH,
  BATTEN_HEIGHT,
  SCREWS_PER_BATTEN,
  FRONT_PANEL_SCREWS,
  SCREWS,
  HANDLE_BOLT,
} from '../constants.ts';
import { hardwareParams } from '../hardware.ts';
import type { Svg } from '../svg.ts';
import type { Drawer, MessageKey, PageContext, Part, PartId, Point, Polygon } from '../types.ts';

interface Hole {
  u: number;
  v: number;
  radius: number;
  cross?: boolean; // drawn as a cross instead of a circle
}
/** A panel or slide behind the part, drawn as a dashed rectangle. */
interface DashedRectangle {
  u: number;
  v: number;
  width: number;
  height: number;
  color?: string;
  label?: string;
}
interface ExtraDimension {
  from: Point;
  to: Point;
  offset: number;
  label: string;
}
/** What to draw on a part, in part coordinates (u along the length, v along the width, from the top left). */
interface PartDrawing {
  outline?: Polygon;
  holes: Hole[];
  dashed: DashedRectangle[];
  notes: string[];
  extraDimensions: ExtraDimension[];
  chainU: number[] | null;
  chainV: number[] | null;
  chainVLeft: boolean;
}
type AddHole = (u: number, v: number, radius: number, extra?: { cross?: boolean }) => void;
/** Fills in the drawing of one kind of part. */
type DrawingBuilder = (id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) => void;

const SLIDE_COLOR = '#c0392b';
const GROOVE_COLOR = '#2c7';
const PANEL_COLOR = '#555';
// Drawn hole radii (mm) by kind of hole, from the hole diameters in src/constants.ts.
const HOLE = {
  sideWall: SCREWS.cabinet.clearanceHole / 2,
  shelf: SCREWS.cabinet.pilotHole / 2,
  handle: HANDLE_BOLT.hole / 2,
  frontScrew: 1.5, // drawn as a cross, the radius is not used
  drawerSide: SCREWS.drawerCorner.clearanceHole / 2,
  drawerPanelEnd: SCREWS.drawerCorner.pilotHole / 2,
  backPanel: SCREWS.backPanel.pilotHole / 2,
  screw: SCREWS.frontPanel.clearanceHole / 2,
  batten: 1.2, // marks where the screws come up into the batten (no pilot hole specified)
};
const PARTS_PER_PAGE = 3;

export default function drawPartsPages({ model, addPage, t }: PageContext) {
  const { formatNumber } = t;
  const hardware = hardwareParams(formatNumber);
  const { bevelAngle, slope, backPanelInnerAt, hasTop } = model.geometry;
  const {
    cabinet,
    frontPanelScrews,
    jointHeights,
    jointScrewsAt,
    cornerScrewPositions,
    backPanelLength,
    part,
    parts,
    hasBattens,
  } = model;

  function sideWallDrawing(id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) {
    drawing.outline = shown.outline;
    jointHeights.forEach((height) =>
      jointScrewsAt(height).forEach((u) => hole(u, cabinet.height - height, HOLE.sideWall)),
    );
    (
      [
        [cabinet.lowerDrawer, 'parts.label.lowerSlide', 'lowerSlideHeight'],
        [cabinet.upperDrawer, 'parts.label.upperSlide', 'upperSlideHeight'],
      ] satisfies [Drawer, MessageKey, string][]
    ).forEach(([drawer, labelKey, parameter]) =>
      drawing.dashed.push({
        u: 0,
        v: cabinet.height - drawer.slideTop,
        width: drawer.depth,
        height: SLIDE_HEIGHT,
        label: t(labelKey, { [parameter]: drawer.bottom }),
        color: SLIDE_COLOR,
      }),
    );
    [
      ...(hasTop ? [[cabinet.height - THICKNESS, backPanelInnerAt(cabinet.height)]] : []),
      [0, backPanelInnerAt(THICKNESS)],
    ].forEach(([bottom, depth]) =>
      drawing.dashed.push({
        u: 0,
        v: cabinet.height - bottom - THICKNESS,
        width: depth,
        height: THICKNESS,
        color: PANEL_COLOR,
      }),
    );
    // Measured from the top edge: top panel (if any), boundary between the drawers, base.
    drawing.chainV = [
      0,
      ...(hasTop ? [THICKNESS] : []),
      cabinet.height - cabinet.drawerBoundary,
      cabinet.height - THICKNESS,
      cabinet.height,
    ];
    drawing.chainVLeft = false;
    drawing.extraDimensions = [
      {
        from: [0, 0],
        to: [backPanelInnerAt(cabinet.height), 0],
        offset: -26,
        label: formatNumber(backPanelInnerAt(cabinet.height)),
      },
    ];
    const [bottomRows, topRows = 0] = jointHeights.map((height) => jointScrewsAt(height).length);
    drawing.notes = [
      t('parts.sideWall.holes', hardware),
      t(hasTop ? 'parts.sideWall.rows' : 'parts.sideWall.rowsNoTop', { bottomRows, topRows }),
      t('parts.sideWall.front', { cabinetHeight: cabinet.height }),
      t('parts.sideWall.dotted'),
      t('parts.mirrored'),
    ];
  }

  function shelfDrawing(id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) {
    const jointHeight = { base: jointHeights[0], top: cabinet.height - THICKNESS / 2 }[id as 'base' | 'top'];
    const screws = jointScrewsAt(jointHeight);
    screws.forEach((v) => {
      hole(0, v, HOLE.shelf);
      hole(shown.length, v, HOLE.shelf);
    });
    drawing.chainV = [0, ...screws, shown.width];
    drawing.chainVLeft = true;
    drawing.notes = [
      t('parts.shelf.holes', hardware),
      t('parts.shelf.positions'),
      t('parts.shelf.front'),
      t('parts.shelf.bevel', { bevel: formatNumber(bevelAngle) }),
    ];
  }

  function frontPanelDrawing(id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) {
    const lower = id === 'frontPanelLower';
    const frontPanel = lower ? cabinet.lowerFrontPanel : cabinet.upperFrontPanel;
    const drawer = lower ? cabinet.lowerDrawer : cabinet.upperDrawer;
    // Distance from the top edge of the front panel to the top of the box, and from its bottom edge to the box.
    const boxTopOffset = frontPanel.bottom + frontPanel.height - (drawer.bottom + drawer.height);
    const bottomOffset = drawer.bottom - frontPanel.bottom;
    const halfSpacing = HANDLE_SPACING / 2;
    cabinet.handleCentres.forEach((centre) =>
      [-halfSpacing, halfSpacing].forEach((offset) => hole(centre + offset, shown.width / 2, HOLE.handle)),
    );
    drawing.dashed.push({
      u: THICKNESS + cabinet.slideClearance,
      v: boxTopOffset,
      width: cabinet.boxWidth,
      height: drawer.height,
      label: t('parts.label.boxBehind'),
      color: SLIDE_COLOR,
    });
    const boxMiddle = frontPanel.bottom + frontPanel.height - (drawer.bottom + drawer.height / 2);
    frontPanelScrews.forEach((u) =>
      hole(2 * THICKNESS + cabinet.slideClearance + u, boxMiddle, HOLE.frontScrew, { cross: true }),
    );
    const [left, right] = cabinet.handleCentres;
    drawing.chainU = [
      0,
      left - halfSpacing,
      left + halfSpacing,
      right - halfSpacing,
      right + halfSpacing,
      cabinet.width,
    ];
    drawing.chainV = [0, boxTopOffset, shown.width - bottomOffset, shown.width];
    drawing.chainVLeft = true;
    drawing.notes = [
      t('parts.front.handleHoles', { ...hardware, spacing: HANDLE_SPACING }),
      t('parts.front.centres', { leftHandleCentre: formatNumber(left), rightHandleCentre: formatNumber(right) }),
      t('parts.front.crosses', { ...hardware, screws: FRONT_PANEL_SCREWS }),
      t('parts.front.offset', { bottomOffset }),
    ];
  }

  function drawerSideDrawing(id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) {
    const drawer = id === 'drawerSideLower' ? cabinet.lowerDrawer : cabinet.upperDrawer;
    drawing.outline = shown.outline;
    // screws into the drawer front (at the front edge) and the drawer back panel (at the back edge)
    cornerScrewPositions(drawer.height).forEach((height) =>
      hole(THICKNESS / 2, drawer.height - height, HOLE.drawerSide),
    );
    cornerScrewPositions(drawer.backHeight).forEach((height) =>
      hole(drawer.depth - THICKNESS / 2, drawer.height - height, HOLE.drawerSide),
    );
    drawing.dashed.push(
      {
        u: 0,
        v: drawer.height - BOTTOM_RISE,
        width: drawer.depth,
        height: THICKNESS_9,
        color: GROOVE_COLOR,
      },
      {
        u: 0,
        v: drawer.height - SLIDE_HEIGHT,
        width: drawer.depth,
        height: SLIDE_HEIGHT,
        label: t('parts.label.slideOutside'),
        color: SLIDE_COLOR,
      },
    );
    drawing.chainU = drawer.isSloped ? [0, drawer.slopeStart, drawer.depth] : null;
    drawing.extraDimensions = drawer.isSloped
      ? [
          {
            from: [drawer.depth, drawer.height - drawer.backHeight],
            to: [drawer.depth, drawer.height],
            offset: -28,
            label: String(drawer.backHeight),
          },
        ]
      : [];
    drawing.chainVLeft = true;
    drawing.chainV = null;
    // Corner points as (depth; height from the bottom), in the order of the outline.
    const corners = model
      .drawerSideProfile(drawer)
      .map(([depth, height]) => `(${formatNumber(depth)};${height})`)
      .join(' ');
    drawing.notes = [
      t('parts.drawerSide.holes', hardware),
      t('parts.drawerSide.corners'),
      corners,
      ...(drawer.isSloped ? [t('parts.drawerSide.slope')] : []),
      t('parts.label.groove', { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET }),
      t('parts.drawerSide.mirrored'),
    ];
  }

  function drawerPanelDrawing(id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) {
    const isFront = id === 'drawerFrontLower' || id === 'drawerFrontUpper';
    const cornerScrews = cornerScrewPositions(shown.width);
    cornerScrews.forEach((v) => {
      hole(0, v, HOLE.drawerPanelEnd);
      hole(shown.length, v, HOLE.drawerPanelEnd);
    });
    if (isFront) {
      frontPanelScrews.forEach((u) => hole(u, shown.width / 2, HOLE.screw));
    }
    drawing.dashed.push({
      u: 0,
      v: shown.width - BOTTOM_RISE,
      width: shown.length,
      height: THICKNESS_9,
      color: GROOVE_COLOR,
    }); // groove (inside)
    drawing.chainV = [0, ...cornerScrews, shown.width];
    drawing.chainVLeft = true;
    drawing.chainU = isFront ? [0, ...frontPanelScrews, shown.length] : null;
    drawing.notes = [
      t('parts.drawerPanel.holes', hardware),
      isFront
        ? t('parts.drawerPanel.frontHoles', { ...hardware, screws: FRONT_PANEL_SCREWS })
        : t('parts.drawerPanel.noFrontHoles'),
      t('parts.label.groove', { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET }),
    ];
  }

  function drawerBottomDrawing(id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) {
    const drawer = id === 'drawerBottomLower' ? cabinet.lowerDrawer : cabinet.upperDrawer;
    // The bottom is held by the grooves on all four sides: the outer GROOVE_DEPTH of each edge sits in a groove.
    const groove = (u: number, v: number, width: number, height: number) =>
      drawing.dashed.push({ u, v, width, height, color: GROOVE_COLOR });
    groove(0, 0, GROOVE_DEPTH, shown.width); // left
    groove(shown.length - GROOVE_DEPTH, 0, GROOVE_DEPTH, shown.width); // right
    groove(0, 0, shown.length, GROOVE_DEPTH); // front
    groove(0, shown.width - GROOVE_DEPTH, shown.length, GROOVE_DEPTH); // back
    drawer.battenPositions.forEach((position) => {
      drawing.dashed.push({
        u: THICKNESS,
        v: position - THICKNESS / 2,
        width: shown.length - 2 * THICKNESS,
        height: THICKNESS,
        color: PANEL_COLOR,
      });
      frontPanelScrews.forEach((u) => hole(THICKNESS + u, position, HOLE.screw));
    });
    drawing.chainV = [0, ...drawer.battenPositions, shown.width];
    drawing.chainVLeft = true;
    drawing.notes = [
      t('parts.drawerBottom.screws'),
      ...(hasBattens
        ? [
            t('parts.drawerBottom.battens', {
              battenPositions: drawer.battenPositions.join(` ${t('common.and')} `),
            }),
          ]
        : []),
      t('parts.drawerBottom.tongue', { depth: GROOVE_DEPTH }),
      t('parts.drawerBottom.front'),
    ];
  }

  function backPanelDrawing(id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) {
    // Screws about every SCREW_PITCH, centred in their share of the edge.
    const screwsAlong = (length: number) => {
      const count = Math.round(length / SCREW_PITCH);
      return Array.from({ length: count }, (_, i) => ((i + 0.5) * length) / count);
    };
    const alongSlope = Math.hypot(1, slope); // a height difference measured along the sloped panel
    // Bands where the panel lies on the top (if any) and the base (measured from the top of the panel).
    const bands = [
      ...(hasTop ? [[0, THICKNESS * alongSlope]] : []),
      [backPanelLength - THICKNESS * alongSlope, backPanelLength],
    ];
    bands.forEach(([from, to]) => {
      drawing.dashed.push({ u: 0, v: from, width: shown.length, height: to - from, color: PANEL_COLOR });
      screwsAlong(shown.length).forEach((u) => hole(u, (from + to) / 2, HOLE.backPanel));
    });
    // Both side edges lie on the side walls.
    [0, shown.length - THICKNESS].forEach((u) => {
      drawing.dashed.push({ u, v: 0, width: THICKNESS, height: shown.width, color: PANEL_COLOR });
      screwsAlong(backPanelLength).forEach((v) => hole(u + THICKNESS / 2, v, HOLE.backPanel));
    });
    drawing.chainV = [0, ...bands.flat().filter((v) => v > 0 && v < backPanelLength), shown.width].map(
      (v) => Math.round(v * 10) / 10,
    );
    drawing.chainVLeft = false;
    drawing.notes = [
      t('parts.back.holes', hardware),
      t('parts.back.dotted'),
      t('parts.back.top'),
      t('parts.back.trim'),
    ];
  }

  function battenDrawing(id: PartId, shown: Part, drawing: PartDrawing, hole: AddHole) {
    frontPanelScrews.forEach((u) => hole(u, BATTEN_HEIGHT / 2, HOLE.batten));
    drawing.chainU = [0, ...frontPanelScrews, shown.length];
    drawing.notes = [
      t('parts.batten.glue', hardware),
      t('parts.batten.through', { screwsPerBatten: SCREWS_PER_BATTEN }),
      t('parts.batten.edge', { height: BATTEN_HEIGHT }),
      t('parts.batten.count', {
        lowerCount: cabinet.lowerDrawer.battenPositions.length,
        upperCount: cabinet.upperDrawer.battenPositions.length,
      }),
    ];
  }

  // Builds the drawing of each part type, see partDrawing.
  const PART_DRAWINGS: Record<PartId, DrawingBuilder> = {
    sideWall: sideWallDrawing,
    top: shelfDrawing,
    base: shelfDrawing,
    frontPanelLower: frontPanelDrawing,
    frontPanelUpper: frontPanelDrawing,
    drawerSideLower: drawerSideDrawing,
    drawerSideUpper: drawerSideDrawing,
    drawerFrontLower: drawerPanelDrawing,
    drawerFrontUpper: drawerPanelDrawing,
    drawerBackLower: drawerPanelDrawing,
    drawerBackUpper: drawerPanelDrawing,
    drawerBottomLower: drawerBottomDrawing,
    drawerBottomUpper: drawerBottomDrawing,
    backPanel: backPanelDrawing,
    batten: battenDrawing,
  };

  // What to draw on a part, in part coordinates (u along the length, v along the width, from the top left):
  // holes, dashed rectangles (panels and slides behind it), dimension chains along u and v, extra dimensions, notes.
  function partDrawing(id: PartId) {
    const shown = part(id);
    const drawing: PartDrawing = {
      holes: [],
      dashed: [],
      notes: [],
      extraDimensions: [],
      chainU: null,
      chainV: null,
      chainVLeft: true,
    };
    const hole: AddHole = (u, v, radius, extra) => drawing.holes.push({ u, v, radius, ...extra });
    PART_DRAWINGS[id]?.(id, shown, drawing, hole);
    return drawing;
  }

  function drawPart(svg: Svg, originX: number, originY: number, shown: Part, maxWidth: number, maxHeight: number) {
    const drawing = partDrawing(shown.id);
    const scale = Math.min(maxWidth / shown.length, maxHeight / shown.width, 1.0);
    const toX = (u: number) => originX + u * scale;
    const toY = (v: number) => originY + v * scale;
    if (drawing.outline) {
      svg.polygon(
        drawing.outline.map((point) => [toX(point[0]), toY(point[1])]),
        { fill: COLORS.plywood, strokeWidth: 1.6 },
      );
    } else {
      svg.rect(toX(0), toY(0), shown.length * scale, shown.width * scale, {
        fill: shown.thickness === THICKNESS_9 ? COLORS.back : COLORS.plywood,
        strokeWidth: 1.6,
      });
    }
    drawing.dashed.forEach((dashed) => {
      svg.rect(toX(dashed.u), toY(dashed.v), dashed.width * scale, dashed.height * scale, {
        dash: '6,4',
        stroke: dashed.color || PANEL_COLOR,
        strokeWidth: 1,
      });
      if (dashed.label) {
        svg.text(toX(dashed.u) + 6, toY(dashed.v) - 4, dashed.label, {
          anchor: 'start',
          size: 11,
          fill: dashed.color || PANEL_COLOR,
          halo: false,
        });
      }
    });
    drawing.holes.forEach((hole) => {
      if (hole.cross) {
        svg.line(toX(hole.u) - 4, toY(hole.v), toX(hole.u) + 4, toY(hole.v), { strokeWidth: 1 });
        svg.line(toX(hole.u), toY(hole.v) - 4, toX(hole.u), toY(hole.v) + 4, { strokeWidth: 1 });
      } else {
        svg.circle(toX(hole.u), toY(hole.v), Math.max(2.4, hole.radius * scale), { fill: '#fff', strokeWidth: 1 });
      }
    });
    svg.dimension(
      toX(0),
      toY(shown.width),
      toX(shown.length),
      toY(shown.width),
      drawing.chainU ? 54 : 26,
      formatNumber(shown.length),
    );
    if (drawing.chainU) {
      dimensionChain(svg, drawing.chainU, 26, { toX, y: toY(shown.width) }, { size: 10 });
    }
    // An extra dimension along the right edge (the low back edge of a sloped drawer side) sits next to the part; the
    // overall height then moves out to the second level, like the length under a chain, so the two do not read as one
    // chain.
    const heightOffset = 28;
    const rightEdgeTaken = drawing.extraDimensions.some(
      (extra) => extra.from[0] === shown.length && extra.to[0] === shown.length,
    );
    svg.dimension(
      toX(shown.length),
      toY(0),
      toX(shown.length),
      toY(shown.width),
      -(rightEdgeTaken ? 2 * heightOffset : heightOffset),
      formatNumber(shown.width),
    );
    if (drawing.chainV) {
      if (drawing.chainVLeft) {
        dimensionChain(svg, drawing.chainV, 28, { toY, x: toX(0) }, { size: 10 });
      } else {
        dimensionChain(svg, drawing.chainV, -62, { toY, x: toX(shown.length) }, { size: 10 });
      }
    }
    drawing.extraDimensions.forEach((extra) =>
      svg.dimension(
        toX(extra.from[0]),
        toY(extra.from[1]),
        toX(extra.to[0]),
        toY(extra.to[1]),
        extra.offset,
        extra.label,
        { size: 10 },
      ),
    );
    return drawing;
  }

  const partPages = Array.from({ length: Math.ceil(parts.length / PARTS_PER_PAGE) }, (_, index) =>
    parts.slice(index * PARTS_PER_PAGE, (index + 1) * PARTS_PER_PAGE).map((shown) => shown.id),
  );
  partPages.forEach((ids, pageIndex) => {
    addPage(t('parts.title', { page: pageIndex + 1, pageCount: partPages.length }), t('parts.scale'), (svg) => {
      let top = 70;
      ids.forEach((id) => {
        const shown = part(id);
        const drawing = drawPart(svg, 110, top + 6, shown, 760, 200);
        const textX = 1030;
        callout(svg, [textX, top + 16], shown.number);
        svg.text(textX + 20, top + 21, shown.name, { anchor: 'start', size: 17, weight: 'bold', halo: false });
        svg.text(textX, top + 50, t('parts.info.quantity', { quantity: shown.quantity, material: shown.material }), {
          anchor: 'start',
          size: 14,
          halo: false,
        });
        const boundingBox = shown.outline ? t('parts.info.boundingBox') : '';
        svg.text(
          textX,
          top + 72,
          t('parts.info.size', {
            length: formatNumber(shown.length),
            width: formatNumber(shown.width),
            thickness: shown.thickness,
            boundingBox,
          }),
          { anchor: 'start', size: 14, halo: false },
        );
        drawing.notes
          .filter(Boolean)
          .forEach((line, index) =>
            svg.text(textX, top + 100 + index * 20, `• ${line}`, { anchor: 'start', size: 13, halo: false }),
          );
        top += 310;
      });
    });
  });
}
