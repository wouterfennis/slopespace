import { makeItems, checkItemsFit, pack } from './nesting.ts';
import { addFinishingPage, needsFinishing, sheetCutLines, CUT_COLOR } from './pages/finishing.ts';
import { CSV_FILES } from './output/files.ts';
import { THICKNESS, THICKNESS_9 } from './constants.ts';
import type { Svg, TextOptions } from './svg.ts';
import type { Nesting, PageContext, Part, PlacedItem, Point, SheetEntry, SheetLayout, Translator } from './types.ts';

// Fill colours of the parts on the sheet layout, by part number.
const PALETTE = [
  '#e9b8b8',
  '#f2d2a0',
  '#f0e29a',
  '#c8e3a8',
  '#a9dcc4',
  '#a8d6ea',
  '#b9c3ef',
  '#d4b7ec',
  '#efb6d9',
  '#d0d0d0',
  '#f5c9a6',
  '#bfe0e0',
  '#e0cfa8',
  '#c9d9a0',
  '#e3b8c8',
  '#b8c8e3',
];
const LABEL_LINE = 16;

// Distributes the parts over sheets and registers the drawing sheets. Returns { sheets18, sheets9, allSheets }.
export default function makeSheetLayout(context: PageContext): Nesting {
  const { settings, model, addPage, t } = context;
  const { sheetLength, sheetWidth, kerf } = settings;
  const { parts } = model;
  const partByNumber = new Map(parts.map((part) => [part.number, part]));
  // Every placed piece comes from a part of the model.
  const partOf = (placed: PlacedItem) => partByNumber.get(placed.number)!;
  const freeParts = parts
    .filter((part) => part.grain === 'free')
    .map((part) => part.number)
    .join(', ');
  const finishingParts = parts
    .filter(needsFinishing)
    .map((part) => part.number)
    .join(', ');

  const sheet = { length: sheetLength, width: sheetWidth, kerf };
  const itemsFor = (thickness: number) => {
    const items = makeItems(parts, thickness, kerf, t);
    checkItemsFit(items, sheet, t);
    return items;
  };
  const sheets18 = pack(itemsFor(THICKNESS), sheet);
  const sheets9 = pack(itemsFor(THICKNESS_9), sheet);
  // percent: share of the sheet that is used.
  const sheetEntry = (layout: SheetLayout, material: string): SheetEntry => {
    const usedArea = layout.placed.reduce((sum, placed) => sum + placed.area, 0);
    return { layout, material, percent: Math.round((usedArea / (sheetLength * sheetWidth)) * 100) };
  };
  const allSheets = [
    ...sheets18.map((layout) => sheetEntry(layout, `${THICKNESS} mm`)),
    ...sheets9.map((layout) => sheetEntry(layout, `${THICKNESS_9} mm`)),
  ];
  allSheets.forEach((entry, index) => {
    addPage(
      t('sheetLayout.title', { number: index + 1, count: allSheets.length, material: entry.material }),
      '1:1,8',
      (svg) => drawSheet(svg, entry, index),
    );
  });
  // After the sheets: how to finish the pairs and the sloped parts. The sheets point to it by page number.
  const finishingPage = addFinishingPage(context, allSheets);

  function drawSheet(svg: Svg, entry: SheetEntry, index: number) {
    const scale = Math.min(0.55, 1360 / sheetLength, 700 / sheetWidth);
    const originX = 40;
    const originY = 110;
    const sheetBottom = originY + sheetWidth * scale;
    svg.text(
      originX,
      originY - 40,
      t('sheetLayout.heading', {
        number: index + 1,
        material: entry.material,
        sheetLength,
        sheetWidth,
        kerf,
        percent: entry.percent,
      }),
      { anchor: 'start', size: 16, weight: 'bold', halo: false },
    );
    svg.rect(originX, originY, sheetLength * scale, sheetWidth * scale, { fill: '#f1f1f1', strokeWidth: 1.5 });
    entry.layout.placed.forEach((placed) => {
      const color = PALETTE[(placed.number - 1) % PALETTE.length];
      const part = partOf(placed);
      const toSheet = ([u, v]: Point): Point => [originX + (placed.x + u) * scale, originY + (placed.y + v) * scale];
      const [left, top] = toSheet([0, 0]);
      const [width, height] = [placed.placedWidth * scale, placed.placedHeight * scale];
      const cutLines = sheetCutLines(part, placed, kerf);
      if (cutLines.length > 0) {
        // The rectangle to saw, hatched where it is waste, with the finished pieces on top and the sloped cut in red.
        svg.rect(left, top, width, height, { fill: 'url(#hatch)', strokeWidth: 1.1 });
        (placed.shapes ?? [part.outline!]).forEach((shape) =>
          svg.polygon(shape.map(toSheet), { fill: color, strokeWidth: 1.1 }),
        );
        cutLines.forEach(([a, b]) => {
          const [[x1, y1], [x2, y2]] = [toSheet(a), toSheet(b)];
          svg.line(x1, y1, x2, y2, { stroke: CUT_COLOR, strokeWidth: 2.5 });
        });
      } else {
        svg.rect(left, top, width, height, { fill: color, strokeWidth: 1.1 });
      }
      const lines = labelLines(part, placed, finishingPage, t);
      const [centreX, centreY] = toSheet([placed.placedWidth / 2, placed.placedHeight / 2]);
      if (height > lines.length * LABEL_LINE + 12) {
        drawLabel(svg, lines, toSheet, placed.placedWidth, placed.placedHeight, cutLines[0]);
      } else if (height > 34) {
        lines
          .slice(0, 2)
          .forEach(([text, options], index) => svg.text(centreX, centreY - 6 + index * 18, text, options));
      } else {
        svg.text(centreX, centreY + 4, `${placed.number} · ${placed.placedWidth} × ${placed.placedHeight}`, {
          size: 10,
          weight: 'bold',
        });
      }
    });
    const sheetRight = originX + sheetLength * scale;
    svg.dimension(originX, sheetBottom, sheetRight, sheetBottom, 24, String(sheetLength));
    svg.dimension(sheetRight, originY, sheetRight, sheetBottom, -24, String(sheetWidth));
    const note = (offset: number, text: string) =>
      svg.text(originX, sheetBottom + offset, text, { anchor: 'start', size: 13, halo: false });
    note(56, t('sheetLayout.note.numbers', { file: CSV_FILES.sheetLayout }));
    note(76, t('sheetLayout.note.grain', { sheetLength, freeParts }));
    note(96, t('sheetLayout.note.sawOrder', { file: CSV_FILES.sawCuts }));
    const hasFinishing = entry.layout.placed.some((placed) => needsFinishing(partOf(placed)));
    if (finishingPage !== null && hasFinishing) {
      note(116, t('sheetLayout.note.finishing', { parts: finishingParts, page: finishingPage }));
    }
  }
  return { sheets18, sheets9, allSheets };
}

// The label of a piece on the sheet: the size to saw here in bold; for a part that needs more cuts (when there is a
// finishing page), what a pair becomes and on which page to finish it.
function labelLines(part: Part, placed: PlacedItem, finishingPage: number | null, t: Translator) {
  const size = `${placed.placedWidth} × ${placed.placedHeight}${placed.rotated ? t('sheetLayout.rotated') : ''}`;
  const lines: [string, TextOptions][] = [
    [`${placed.number} · ${placed.name}`, { size: 12 }],
    [size, { size: 13, weight: 'bold' }],
  ];
  if (finishingPage === null || !needsFinishing(part)) {
    return lines;
  }
  const pairShapes = placed.shapes; // only set for a pair
  if (pairShapes) {
    const finished = t('finishing.finished', { count: pairShapes.length, length: part.length, width: part.width });
    lines.push([t('sheetLayout.becomes', { finished }), { size: 11 }]);
  }
  lines.push([t('sheetLayout.finish', { page: finishingPage }), { size: 12, weight: 'bold', fill: CUT_COLOR }]);
  return lines;
}

// A label of several lines in a piece: centred, or with a sloped cut in the corner furthest from it (anchored to
// that corner), so the cut stays visible. In the piece's coordinates (width × height).
function drawLabel(
  svg: Svg,
  lines: [string, TextOptions][],
  toSheet: (point: Point) => Point,
  width: number,
  height: number,
  cut?: [Point, Point],
) {
  if (!cut) {
    const [centreX, centreY] = toSheet([width / 2, height / 2]);
    const firstLine = centreY - ((lines.length - 1) * LABEL_LINE) / 2 + 4;
    lines.forEach(([text, options], index) => svg.text(centreX, firstLine + index * LABEL_LINE, text, options));
    return;
  }
  const [[startU, startV], [endU, endV]] = cut;
  const distance = ([u, v]: Point) =>
    Math.abs((endU - startU) * (startV - v) - (startU - u) * (endV - startV)) /
    Math.hypot(endU - startU, endV - startV);
  // On a tie, the top right first: the parts to the left are often narrow strips whose label runs over.
  const corners: Point[] = [
    [width, 0],
    [0, height],
    [0, 0],
    [width, height],
  ];
  const corner = corners.reduce(
    (best, candidate) => (distance(candidate) > distance(best) + 1 ? candidate : best),
    corners[0],
  );
  const [cornerX, cornerY] = toSheet(corner);
  const atLeft = corner[0] === 0;
  const anchor = atLeft ? 'start' : 'end';
  const labelX = cornerX + (atLeft ? 6 : -6);
  const firstLine = corner[1] === 0 ? cornerY + 18 : cornerY - 8 - (lines.length - 1) * LABEL_LINE;
  lines.forEach(([text, options], index) =>
    svg.text(labelX, firstLine + index * LABEL_LINE, text, { ...options, anchor }),
  );
}
