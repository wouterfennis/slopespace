import { area, EPSILON } from './util.ts';
import type {
  Cut,
  Edge,
  FreeRectangle,
  Item,
  Part,
  Point,
  Polygon,
  SheetLayout,
  SheetSize,
  Translator,
} from './types.ts';

/** A sheet while it is being filled: the placement order that wins is only known afterwards. */
type PackedSheet = Omit<SheetLayout, 'order'>;
type ItemOrder = (a: Item, b: Item) => number;

// Sheet layout without drawing: parts -> sheets with positions and saw cuts.
// All positions in mm from the top-left corner of the sheet (x along the length, y across the width).
// The layout is guillotine: every free rectangle is split off with two through-cuts,
// so every layout can be cut on an ordinary table saw.

// Two identical polygons (the second rotated 180°) against each other along the edge from point `from` to point
// `to`, with a saw kerf between them. Returns the bounding box and both shapes inside it.
function pair(polygon: Polygon, from: number, to: number, kerf: number): PairBlock {
  const sumX = polygon[from][0] + polygon[to][0];
  const sumY = polygon[from][1] + polygon[to][1];
  let rotated = polygon.map((point): Point => [sumX - point[0], sumY - point[1]]);
  const edgeX = polygon[to][0] - polygon[from][0];
  const edgeY = polygon[to][1] - polygon[from][1];
  const edgeLength = Math.hypot(edgeX, edgeY);
  let normalX = edgeY / edgeLength;
  let normalY = -edgeX / edgeLength;
  const centre = (points: Polygon): Point => [
    points.reduce((sum, point) => sum + point[0], 0) / points.length,
    points.reduce((sum, point) => sum + point[1], 0) / points.length,
  ];
  const centreA = centre(polygon);
  const centreB = centre(rotated);
  if (normalX * (centreB[0] - centreA[0]) + normalY * (centreB[1] - centreA[1]) < 0) {
    normalX = -normalX;
    normalY = -normalY;
  }
  rotated = rotated.map((point): Point => [point[0] + normalX * kerf, point[1] + normalY * kerf]);
  const all = [...polygon, ...rotated];
  const minX = Math.min(...all.map((point) => point[0]));
  const minY = Math.min(...all.map((point) => point[1]));
  const shift = (points: Polygon) => points.map((point): Point => [point[0] - minX, point[1] - minY]);
  const width = Math.max(...all.map((point) => point[0])) - minX;
  const height = Math.max(...all.map((point) => point[1])) - minY;
  const shapes: [Polygon, Polygon] = [shift(polygon), shift(rotated)];
  return { width: Math.ceil(width), height: Math.ceil(height), shapes };
}

/** A pair block as `pair` returns it: the rectangle to saw from the sheet and both shapes inside it. */
interface PairBlock {
  width: number;
  height: number;
  shapes: [Polygon, Polygon];
}

// How a pair is finished after the block is cut out of the sheet (`pairEdge` as the part's, the kerf as `pair` used):
// the diagonal saw line, extended to the edges of the block, and per piece the edges that still have waste beyond
// them: vertical edges are cuts to length, horizontal edges cuts to height. Waste no wider than the kerf (plus half
// a millimetre for rounding the block up) is no extra cut.
function pairCuts({ width, height, shapes }: PairBlock, [from, to]: [number, number], kerf: number) {
  const [first, second] = shapes;
  // The rotated piece has the same edge between its points `to` and `from`, a kerf away: the saw runs in between.
  const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = middle(first[from], second[to]);
  const end = middle(first[to], second[from]);
  const direction = [end[0] - start[0], end[1] - start[1]];
  let lowest = -Infinity;
  let highest = Infinity;
  [width, height].forEach((size, axis) => {
    if (Math.abs(direction[axis]) > EPSILON) {
      const [a, b] = [-start[axis] / direction[axis], (size - start[axis]) / direction[axis]];
      lowest = Math.max(lowest, Math.min(a, b));
      highest = Math.min(highest, Math.max(a, b));
    }
  });
  const along = (factor: number): Point => [start[0] + direction[0] * factor, start[1] + direction[1] * factor];
  const diagonal: Edge = [along(lowest), along(highest)];
  const minimumWaste = kerf + 0.5;
  const pieces = shapes.map((shape) => {
    const toLength: Edge[] = [];
    const toHeight: Edge[] = [];
    shape.forEach((point, index) => {
      const next = shape[(index + 1) % shape.length];
      if (Math.abs(point[0] - next[0]) < EPSILON && Math.min(point[0], width - point[0]) > minimumWaste) {
        toLength.push([point, next]);
      } else if (Math.abs(point[1] - next[1]) < EPSILON && Math.min(point[1], height - point[1]) > minimumWaste) {
        toHeight.push([point, next]);
      }
    });
    return { toLength, toHeight };
  });
  return { diagonal, pieces };
}

// Pieces to place for one sheet thickness. Grain 'length' (default) may not be rotated, 'free' may.
function makeItems(parts: Part[], thickness: number, kerf: number, t: Translator): Item[] {
  const items: Item[] = [];
  parts
    .filter((part) => part.thickness === thickness)
    .forEach((part) => {
      if (part.pairEdge) {
        // A part with pairEdge always has an outline (model/parts.ts).
        const paired = pair(part.outline!, part.pairEdge[0], part.pairEdge[1], kerf);
        items.push({
          number: part.number,
          name: t('nesting.pair', { name: part.name }),
          width: paired.width,
          height: paired.height,
          fixedGrain: true,
          shapes: paired.shapes,
          area: 2 * area(part.outline!),
        });
      } else {
        for (let i = 0; i < part.quantity; i++) {
          items.push({
            number: part.number,
            name: part.name,
            width: part.length,
            height: part.width,
            fixedGrain: part.grain !== 'free',
            area: part.length * part.width,
          });
        }
      }
    });
  return items;
}

// Does the piece fit on an empty sheet the way the packer may place it?
const fitsAsIs = (item: Item, { length, width }: SheetSize) => item.width <= length && item.height <= width;
const fitsRotated = (item: Item, { length, width }: SheetSize) => item.height <= length && item.width <= width;

// Throws an error for the user when a piece can never be placed: too big, or only fits across the grain.
function checkItemsFit(items: Item[], sheet: SheetSize, t: Translator): void {
  for (const item of items) {
    if (fitsAsIs(item, sheet) || (!item.fixedGrain && fitsRotated(item, sheet))) {
      continue;
    }
    const params = {
      number: item.number,
      name: item.name,
      length: t.formatNumber(item.width),
      width: t.formatNumber(item.height),
      sheetLength: sheet.length,
      sheetWidth: sheet.width,
    };
    throw new Error(t(fitsRotated(item, sheet) ? 'model.error.partAgainstGrain' : 'model.error.partTooBig', params));
  }
}

// Orders in which the pieces are placed; the best result wins (first one on a tie).
const ORDERS: [name: string, sortBy: ItemOrder][] = [
  ['area', (a, b) => b.width * b.height - a.width * a.height],
  [
    'longest side',
    (a, b) => Math.max(b.width, b.height) - Math.max(a.width, a.height) || b.width * b.height - a.width * a.height,
  ],
  ['height', (a, b) => b.height - a.height || b.width - a.width],
  ['width', (a, b) => b.width - a.width || b.height - a.height],
];

// How the item fits in the free rectangle in one orientation, with a score (the smallest leftover, lower is better),
// or null when it does not fit.
function fitIn(free: FreeRectangle, item: Item, rotated: boolean, kerf: number) {
  const neededWidth = (rotated ? item.height : item.width) + kerf;
  const neededHeight = (rotated ? item.width : item.height) + kerf;
  if (neededWidth > free.width || neededHeight > free.height) {
    return null;
  }
  const ROTATION_PENALTY = 40; // prefer the unrotated position when both are about as good
  const score = Math.min(free.width - neededWidth, free.height - neededHeight) + (rotated ? ROTATION_PENALTY : 0);
  return { rotated, neededWidth, neededHeight, score };
}

// The free rectangle (and rotation) that leaves the smallest leftover for the item, or null when it fits nowhere.
/** Where an item goes: the free rectangle (index), its rotation and the room it takes including the kerf. */
type Position = NonNullable<ReturnType<typeof fitIn>> & { index: number };

function bestPosition(freeRectangles: FreeRectangle[], item: Item, kerf: number): Position | null {
  const orientations = item.fixedGrain ? [false] : [false, true];
  let best: Position | null = null;
  freeRectangles.forEach((free, index) => {
    for (const rotated of orientations) {
      const fit = fitIn(free, item, rotated, kerf);
      if (fit && (!best || fit.score < best.score)) {
        best = { index, ...fit };
      }
    }
  });
  return best;
}

// Places one item on the sheet in the free rectangle that leaves the smallest leftover, and records the saw cuts.
// Returns false when it does not fit.
function place(sheet: PackedSheet, item: Item, { length, width, kerf }: SheetSize): boolean {
  const best = bestPosition(sheet.freeRectangles, item, kerf);
  if (!best) {
    return false;
  }
  const free = sheet.freeRectangles.splice(best.index, 1)[0];
  const depth = free.depth || 0;
  const placedWidth = best.neededWidth - kerf;
  const placedHeight = best.neededHeight - kerf;
  sheet.placed.push({ ...item, x: free.x, y: free.y, placedWidth, placedHeight, rotated: best.rotated });
  const restWidth = free.width - best.neededWidth;
  const restHeight = free.height - best.neededHeight;
  const endX = Math.min(free.x + free.width, length);
  const endY = Math.min(free.y + free.height, width);
  const cut = (direction: Cut['direction'], position: number, from: number, to: number, cutDepth: number) =>
    sheet.cuts.push({ direction, position, from, to, depth: cutDepth });
  let right: FreeRectangle;
  let below: FreeRectangle;
  if (restWidth < restHeight) {
    // first across the full width of the free rectangle, then next to the piece
    right = { x: free.x + best.neededWidth, y: free.y, width: restWidth, height: best.neededHeight, depth: depth + 1 };
    below = { x: free.x, y: free.y + best.neededHeight, width: free.width, height: restHeight, depth: depth + 1 };
    if (restHeight > 0) {
      cut('y', free.y + placedHeight, free.x, endX, depth);
    }
    if (restWidth > 0) {
      cut('x', free.x + placedWidth, free.y, free.y + placedHeight, depth + 1);
    }
  } else {
    right = { x: free.x + best.neededWidth, y: free.y, width: restWidth, height: free.height, depth: depth + 1 };
    below = { x: free.x, y: free.y + best.neededHeight, width: best.neededWidth, height: restHeight, depth: depth + 1 };
    if (restWidth > 0) {
      cut('x', free.x + placedWidth, free.y, endY, depth);
    }
    if (restHeight > 0) {
      cut('y', free.y + placedHeight, free.x, free.x + placedWidth, depth + 1);
    }
  }
  [right, below].forEach((rest) => {
    if (rest.width > 0 && rest.height > 0) {
      sheet.freeRectangles.push(rest);
    }
  });
  return true;
}

function packWith(items: Item[], options: SheetSize, sortBy: ItemOrder): PackedSheet[] {
  const { length, width, kerf } = options;
  const sheets: PackedSheet[] = [];
  [...items].sort(sortBy).forEach((item) => {
    for (const sheet of sheets) {
      if (place(sheet, item, options)) {
        return;
      }
    }
    const sheet: PackedSheet = {
      freeRectangles: [{ x: 0, y: 0, width: length + kerf, height: width + kerf, depth: 0 }],
      placed: [],
      cuts: [],
    };
    sheets.push(sheet);
    // checkItemsFit has already refused pieces that do not fit on an empty sheet.
    if (!place(sheet, item, options)) {
      throw new Error(`Internal error: piece does not fit on an empty sheet: ${item.name}`);
    }
  });
  return sheets;
}

// Tries all orders; the fewest sheets wins, then the least filled last sheet (largest offcut).
function pack(items: Item[], options: SheetSize): SheetLayout[] {
  let bestResult: { sheets: PackedSheet[]; lastSheetArea: number; order: string } | null = null;
  for (const [name, sortBy] of ORDERS) {
    const sheets = packWith(items, options, sortBy);
    // There is always a sheet: both thicknesses have parts, so items is never empty.
    const lastSheetArea = sheets.at(-1)!.placed.reduce((sum, placed) => sum + placed.area, 0);
    if (
      !bestResult ||
      sheets.length < bestResult.sheets.length ||
      (sheets.length === bestResult.sheets.length && lastSheetArea < bestResult.lastSheetArea)
    ) {
      bestResult = { sheets, lastSheetArea, order: name };
    }
  }
  const { sheets, order } = bestResult!; // ORDERS is not empty
  return sheets.map((sheet) => ({ ...sheet, order }));
}

// Saw cuts of one sheet in an executable order (large cuts first, then per sub-piece).
function sawCuts(sheet: { cuts: Cut[] }): Cut[] {
  return [...sheet.cuts].sort(
    (a, b) => a.depth - b.depth || a.direction.localeCompare(b.direction) || a.position - b.position,
  );
}

export type { PairBlock };
export { pair, pairCuts, makeItems, checkItemsFit, pack, packWith, sawCuts, ORDERS };
