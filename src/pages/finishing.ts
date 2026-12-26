import { pairCuts } from '../nesting.ts';
import type { PairBlock } from '../nesting.ts';
import { PAGE_WIDTH } from '../page.ts';
import { EPSILON } from '../util.ts';
import type { Svg } from '../svg.ts';
import type { Edge, PageContext, Part, PlacedItem, Point, Polygon, SheetEntry } from '../types.ts';

type Side = 'top' | 'bottom' | 'left' | 'right';
/** A dimension along one edge of the rectangle that is cut from the sheet, from `from` to `to` along that edge. */
interface Mark {
  side: Side;
  from: number;
  to: number;
  label: string;
}
/** One part on the finishing page: the rectangle cut from the sheet, the finished pieces in it and the steps. */
interface FinishingItem {
  part: Part;
  width: number;
  height: number;
  shapes: Polygon[];
  subtitle: string;
  steps: { text: string; edges: Edge[]; solid: boolean }[];
  marks: Mark[];
}

// The sloped cuts and the step numbers that point to them, on the sheets and on the finishing page.
const CUT_COLOR = '#c0392b';
const MARKER_RADIUS = 12;
// Left and right margin of the page (page units); the parts share the width in between as columns.
const PAGE_MARGIN = 40;
// Drawing area per part (page units): the rectangle with two levels of dimension lines around it.
const DRAWING_TOP = 150;
const DRAWING_HEIGHT = 480;
const DIMENSION_ROOM = 80;
const INNER_OFFSET = 28;
const OUTER_OFFSET = 60;
const TEXT_SIZE = 16;
const LINE_HEIGHT = 21;

// The edges of a single (not paired) part's outline that do not lie on its bounding rectangle: the cuts to make after
// sawing the rectangle from the sheet. Empty for a rectangle or a part without an outline. In part coordinates.
function slopeEdges(part: Part): Edge[] {
  const { outline } = part;
  if (!outline || part.pairEdge) {
    return [];
  }
  const onBorder = ([u, v]: Point, [u2, v2]: Point) =>
    (Math.abs(u - u2) < EPSILON && (Math.abs(u) < EPSILON || Math.abs(u - part.length) < EPSILON)) ||
    (Math.abs(v - v2) < EPSILON && (Math.abs(v) < EPSILON || Math.abs(v - part.width) < EPSILON));
  return outline
    .map((point, index): Edge => [point, outline[(index + 1) % outline.length]])
    .filter(([a, b]) => !onBorder(a, b));
}

// A placed pair as the block `pairCuts` works on: the rectangle as placed on the sheet, with both shapes in it.
const pairBlock = (placed: PlacedItem, shapes: [Polygon, Polygon]): PairBlock => ({
  width: placed.placedWidth,
  height: placed.placedHeight,
  shapes,
});

// The red lines on a sheet for a placed piece: the diagonal of a pair, or the slope of a single sloped part (in the
// placed piece's coordinates; none for a rotated piece, whose outline would have to be turned).
function sheetCutLines(part: Part, placed: PlacedItem, kerf: number): Edge[] {
  if (placed.shapes && part.pairEdge) {
    return [pairCuts(pairBlock(placed, placed.shapes), part.pairEdge, kerf).diagonal];
  }
  return placed.rotated ? [] : slopeEdges(part);
}

/** Parts that need more cuts after the sheet: pairs and single sloped parts. */
const needsFinishing = (part: Part) => Boolean(part.pairEdge) || slopeEdges(part).length > 0;

// Where a cut meets the edge of the rectangle, measured from the nearest corner: the marks to draw it. Nothing for an
// end in a corner.
function endMarks([a, b]: Edge, width: number, height: number, formatNumber: (value: number) => string): Mark[] {
  const nearest = (position: number, size: number): [number, number] =>
    position < size / 2 ? [0, position] : [position, size];
  const marks: Mark[] = [];
  for (const [u, v] of [a, b]) {
    const atLeft = Math.abs(u) < EPSILON;
    const atRight = Math.abs(u - width) < EPSILON;
    const atTop = Math.abs(v) < EPSILON;
    const atBottom = Math.abs(v - height) < EPSILON;
    if ((atLeft || atRight) && !atTop && !atBottom) {
      const [from, to] = nearest(v, height);
      marks.push({ side: atLeft ? 'left' : 'right', from, to, label: formatNumber(to - from) });
    } else if ((atTop || atBottom) && !atLeft && !atRight) {
      const [from, to] = nearest(u, width);
      marks.push({ side: atTop ? 'top' : 'bottom', from, to, label: formatNumber(to - from) });
    }
  }
  return marks;
}

// A step number in a red circle, on the drawing and in the list below it.
function stepMarker(svg: Svg, x: number, y: number, step: number) {
  svg.circle(x, y, MARKER_RADIUS, { fill: '#fff', stroke: CUT_COLOR, strokeWidth: 2.2 });
  svg.text(x, y + 6, step, { size: 16, weight: 'bold', fill: CUT_COLOR, halo: false });
}

// Splits a text into lines of at most `width` page units (estimated: Arial averages about half the font size per
// character).
function wrap(text: string, width: number, size: number) {
  const perLine = Math.max(10, Math.floor(width / (size * 0.5)));
  return text.split(' ').reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= perLine) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
    return lines;
  }, []);
}

// Registers the page that shows, per part that needs more cuts after the sheet (pairs and single sloped parts), how
// to get from the rectangle cut from the sheet to the finished parts: a large drawing with the cuts in red, their step
// numbers and the dimensions to mark them, and the numbered steps. Returns the page number, or null when no part
// needs it.
function addFinishingPage({ settings, model, addPage, t }: PageContext, allSheets: SheetEntry[]): number | null {
  const { kerf } = settings;
  const { formatNumber } = t;
  const placements = (part: Part) =>
    allSheets.flatMap((entry, index) =>
      entry.layout.placed
        .filter((placed) => placed.number === part.number)
        .map((placed) => ({ placed, sheetNumber: index + 1 })),
    );
  const sheetsOf = (part: Part) => [...new Set(placements(part).map((found) => found.sheetNumber))].join(', ');
  const finished = (part: Part) =>
    t('finishing.finished', { count: part.quantity, length: part.length, width: part.width });

  function pairItem(part: Part, pairEdge: [number, number]): FinishingItem | null {
    const placed = placements(part).find((found) => found.placed.shapes)?.placed;
    const shapes = placed?.shapes;
    if (!placed || !shapes) {
      return null;
    }
    const { placedWidth: width, placedHeight: height } = placed;
    const cuts = pairCuts(pairBlock(placed, shapes), pairEdge, kerf);
    const sheets = sheetsOf(part);
    // The cuts after the diagonal, dashed; a kind of cut that no piece needs is left out.
    const finishingSteps = [
      {
        text: t('finishing.step.toLength', { length: formatNumber(part.length) }),
        edges: cuts.pieces.flatMap((piece) => piece.toLength),
      },
      {
        text: t('finishing.step.toHeight', { width: formatNumber(part.width) }),
        edges: cuts.pieces.flatMap((piece) => piece.toHeight),
      },
    ];
    const steps: FinishingItem['steps'] = [
      { text: t('finishing.step.block', { width, height, sheets }), edges: [], solid: true },
      { text: t('finishing.step.diagonal'), edges: [cuts.diagonal], solid: true },
      ...finishingSteps.filter((step) => step.edges.length > 0).map((step) => ({ ...step, solid: false })),
    ];
    // Each finishing cut, measured from the opposite outer edge of its piece: the finished length or height, along
    // the block edge the piece lies on.
    const finishingMarks = shapes.flatMap((shape, index): Mark[] => {
      const us = shape.map((point) => point[0]);
      const vs = shape.map((point) => point[1]);
      const opposite = (value: number, values: number[]) =>
        value === Math.min(...values) ? Math.max(...values) : Math.min(...values);
      return [
        ...cuts.pieces[index].toLength.map(([[u]]): Mark => ({
          side: Math.min(...vs) < EPSILON ? 'top' : 'bottom',
          from: opposite(u, us),
          to: u,
          label: formatNumber(part.length),
        })),
        ...cuts.pieces[index].toHeight.map(([[, v]]): Mark => ({
          side: Math.min(...us) < EPSILON ? 'left' : 'right',
          from: opposite(v, vs),
          to: v,
          label: formatNumber(part.width),
        })),
      ];
    });
    return {
      part,
      width,
      height,
      shapes,
      subtitle: t('finishing.fromBlock', { width, height, sheets }),
      steps,
      marks: [...endMarks(cuts.diagonal, width, height, formatNumber), ...finishingMarks],
    };
  }

  function singleItem(part: Part): FinishingItem {
    const edges = slopeEdges(part);
    const { length: width, width: height, quantity: count } = part;
    const sheets = sheetsOf(part);
    return {
      part,
      width,
      height,
      shapes: [part.outline!],
      subtitle: t('finishing.fromRectangle', { width, height, sheets }),
      steps: [
        { text: t('finishing.step.rectangle', { count, width, height, sheets }), edges: [], solid: true },
        { text: t('finishing.step.diagonal'), edges, solid: true },
      ],
      marks: edges.flatMap((edge) => endMarks(edge, width, height, formatNumber)),
    };
  }

  const items = model.parts
    .filter(needsFinishing)
    .map((part) => (part.pairEdge ? pairItem(part, part.pairEdge) : singleItem(part)))
    .filter((item): item is FinishingItem => item !== null);
  if (items.length === 0) {
    return null;
  }
  return addPage(t('finishing.title'), t('parts.scale'), (svg) => {
    const columnWidth = (PAGE_WIDTH - 2 * PAGE_MARGIN) / items.length;
    items.forEach((item, column) => drawItem(svg, item, PAGE_MARGIN + column * columnWidth, columnWidth));
    svg.text(PAGE_MARGIN, 930, t('finishing.legend'), { anchor: 'start', size: 14, halo: false });
  });

  function drawItem(svg: Svg, item: FinishingItem, left: number, columnWidth: number) {
    const { part, width, height } = item;
    const textWidth = columnWidth - 30;
    svg.text(left, 70, t('finishing.heading', { number: part.number, name: part.name, finished: finished(part) }), {
      anchor: 'start',
      size: 19,
      weight: 'bold',
      halo: false,
    });
    wrap(item.subtitle, textWidth, 14).forEach((line, index) =>
      svg.text(left, 94 + index * 18, line, { anchor: 'start', size: 14, halo: false }),
    );

    const scale = Math.min((columnWidth - 2 * DIMENSION_ROOM) / width, (DRAWING_HEIGHT - 2 * DIMENSION_ROOM) / height);
    const originX = left + (columnWidth - width * scale) / 2;
    const originY = DRAWING_TOP + DIMENSION_ROOM;
    const toPage = ([u, v]: Point): Point => [originX + u * scale, originY + v * scale];
    const [right, bottom] = toPage([width, height]);

    // The rectangle from the sheet, hatched where it is waste, with the finished pieces on top.
    svg.rect(originX, originY, width * scale, height * scale, { fill: 'url(#hatch)', strokeWidth: 1.4 });
    item.shapes.forEach((shape) => svg.polygon(shape.map(toPage), { fill: '#f2d2a0', strokeWidth: 1.4 }));

    const dimension = (side: Side, from: number, to: number, offset: number, label: string) => {
      if (Math.abs(to - from) < 0.5) {
        return;
      }
      const [low, high] = [Math.min(from, to), Math.max(from, to)];
      const options = { size: 14 };
      if (side === 'top' || side === 'bottom') {
        const y = side === 'top' ? originY : bottom;
        const signed = side === 'top' ? -offset : offset;
        svg.dimension(toPage([low, 0])[0], y, toPage([high, 0])[0], y, signed, label, options);
      } else {
        const x = side === 'left' ? originX : right;
        const signed = side === 'left' ? offset : -offset;
        svg.dimension(x, toPage([0, low])[1], x, toPage([0, high])[1], signed, label, options);
      }
    };
    // The rectangle itself outermost; the marks for the cuts closer in.
    dimension('bottom', 0, width, OUTER_OFFSET, String(width));
    dimension('left', 0, height, OUTER_OFFSET, String(height));
    item.marks.forEach((mark) => dimension(mark.side, mark.from, mark.to, INNER_OFFSET, mark.label));

    // The cuts in red with their step numbers on them: sloped cuts solid, finishing cuts dashed.
    const cutLines = item.steps.flatMap((step, stepIndex) =>
      step.edges.map((edge) => ({ edge, step: stepIndex + 1, solid: step.solid })),
    );
    cutLines.forEach(({ edge: [a, b], solid }) => {
      const [[x1, y1], [x2, y2]] = [toPage(a), toPage(b)];
      svg.line(x1, y1, x2, y2, { stroke: CUT_COLOR, strokeWidth: 3.5, dash: solid ? undefined : '9,5' });
    });
    cutLines.forEach(({ edge: [a, b], step }) => {
      const [[x1, y1], [x2, y2]] = [toPage(a), toPage(b)];
      stepMarker(svg, (x1 + x2) / 2, (y1 + y2) / 2, step);
    });

    // The steps, numbered like the circles on the drawing.
    let y = DRAWING_TOP + DRAWING_HEIGHT + 30;
    item.steps.forEach((step, stepIndex) => {
      stepMarker(svg, left + MARKER_RADIUS, y - 6, stepIndex + 1);
      const lines = wrap(step.text, textWidth - 2 * MARKER_RADIUS - 12, TEXT_SIZE);
      lines.forEach((line, index) =>
        svg.text(left + 2 * MARKER_RADIUS + 12, y + index * LINE_HEIGHT, line, {
          anchor: 'start',
          size: TEXT_SIZE,
          halo: false,
        }),
      );
      y += lines.length * LINE_HEIGHT + 12;
    });
    svg.text(left, y + 6, t('finishing.result', { finished: finished(part) }), {
      anchor: 'start',
      size: 17,
      weight: 'bold',
      halo: false,
    });
  }
}

export { addFinishingPage, needsFinishing, sheetCutLines, slopeEdges, CUT_COLOR };
