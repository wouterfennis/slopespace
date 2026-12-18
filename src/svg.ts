import { createTranslator } from './i18n/index.ts';
import type { Model, PartId, Point, Polygon, Translator } from './types.ts';

/** A point in cabinet coordinates (x, y, z). */
type Point3 = [number, number, number];
/** Projects a point in cabinet coordinates onto the drawing. */
type Projection = (x: number, y: number, z: number) => Point;

interface DrawOptions {
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  dash?: string;
}
interface TextOptions extends DrawOptions {
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: string;
  rotation?: number;
  /** White outline behind the text; default on. */
  halo?: boolean;
}
interface DimensionOptions {
  arrow?: number; // arrow size
  size?: number; // font size
}
/** A solid in an exploded view: a (y, z) outline extruded from x[0] to x[1], moved out by offset. */
interface ExplodedItem {
  number?: number; // part number for the callout; only needed with callouts
  x: [number, number];
  outline: Polygon;
  offset?: Point3;
  color: string;
}
interface PreparedItem extends ExplodedItem {
  x0: number;
  x1: number;
  centre: Point3;
  order: number;
}
/** Positions along x, drawn at y; or positions along y, drawn at x. */
type ChainAxis = { toX: (position: number) => number; y: number } | { toY: (position: number) => number; x: number };

// ================= svg helpers =================
const escapeXml = (text: unknown) =>
  String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const DIMENSION_COLOR = '#1a4fa0';

// Numbers the hatch pattern of each drawing, so drawings in one HTML page do not share it.
let drawingCount = 0;

// Drawing options (all optional): stroke, strokeWidth, fill, dash; for text also size, anchor, weight, rotation,
// halo (white outline behind the text, default on).
class Svg {
  elements: string[] = [];
  formatNumber: Translator['formatNumber'];
  width: number;
  height: number;
  id: number;
  constructor(width: number, height: number, formatNumber = createTranslator().formatNumber) {
    this.formatNumber = formatNumber;
    this.width = width;
    this.height = height;
    this.id = ++drawingCount;
  }
  raw(markup: string) {
    this.elements.push(markup);
  }
  strokeAttributes(options: DrawOptions) {
    const stroke = options.stroke ?? '#111';
    const dash = options.dash ? ` stroke-dasharray="${options.dash}"` : '';
    return `stroke="${stroke}" stroke-width="${options.strokeWidth || 1}" fill="${options.fill || 'none'}"${dash} stroke-linejoin="round"`;
  }
  line(x1: number, y1: number, x2: number, y2: number, options: DrawOptions = {}) {
    this.raw(
      `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" ${this.strokeAttributes(options)}/>`,
    );
  }
  rect(x: number, y: number, width: number, height: number, options: DrawOptions = {}) {
    this.raw(
      `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${width.toFixed(2)}" height="${height.toFixed(2)}" ${this.strokeAttributes(options)}/>`,
    );
  }
  polygon(points: Polygon, options: DrawOptions = {}) {
    const coordinates = points.map(([x, y]) => [x.toFixed(2), y.toFixed(2)].join(',')).join(' ');
    this.raw(`<polygon points="${coordinates}" ${this.strokeAttributes(options)}/>`);
  }
  circle(x: number, y: number, radius: number, options: DrawOptions = {}) {
    this.raw(
      `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${radius.toFixed(2)}" ${this.strokeAttributes(options)}/>`,
    );
  }
  text(x: number, y: number, text: string | number, options: TextOptions = {}) {
    this.raw(
      `<text transform="translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${options.rotation || 0})" font-size="${options.size || 13}" text-anchor="${options.anchor || 'middle'}" fill="${options.fill || '#111'}" font-weight="${options.weight || 'normal'}"${
        options.halo === false ? '' : ' stroke="#fff" stroke-width="3.5" paint-order="stroke"'
      }>${escapeXml(text)}</text>`,
    );
  }
  // Dimension line between two points, `offset` px beside them, with a label. options: arrow (size), size (font).
  dimension(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    offset: number,
    label: string,
    options: DimensionOptions = {},
  ) {
    const deltaX = x2 - x1;
    const deltaY = y2 - y1;
    const length = Math.hypot(deltaX, deltaY);
    if (length < 0.5) {
      return;
    }
    const unitX = deltaX / length;
    const unitY = deltaY / length;
    const normalX = -unitY;
    const normalY = unitX;
    const side = Math.sign(offset) || 1;
    const startX = x1 + normalX * offset;
    const startY = y1 + normalY * offset;
    const endX = x2 + normalX * offset;
    const endY = y2 + normalY * offset;
    const lineStyle = { stroke: DIMENSION_COLOR, strokeWidth: 0.8 };
    this.line(
      x1 + normalX * side * 3,
      y1 + normalY * side * 3,
      startX + normalX * side * 5,
      startY + normalY * side * 5,
      lineStyle,
    );
    this.line(
      x2 + normalX * side * 3,
      y2 + normalY * side * 3,
      endX + normalX * side * 5,
      endY + normalY * side * 5,
      lineStyle,
    );
    this.line(startX, startY, endX, endY, lineStyle);
    const arrowSize = options.arrow || 6;
    if (length > arrowSize * 3) {
      arrow(this, startX, startY, unitX, unitY, arrowSize);
      arrow(this, endX, endY, -unitX, -unitY, arrowSize);
    } else {
      // too short for arrows inside: arrows outside, pointing inwards
      arrow(this, startX, startY, -unitX, -unitY, arrowSize);
      arrow(this, endX, endY, unitX, unitY, arrowSize);
      this.line(startX - unitX * 14, startY - unitY * 14, startX, startY, lineStyle);
      this.line(endX + unitX * 14, endY + unitY * 14, endX, endY, lineStyle);
    }
    let angle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;
    if (angle > 90) {
      angle -= 180;
    }
    if (angle < -90) {
      angle += 180;
    }
    this.raw(
      `<text transform="translate(${((startX + endX) / 2).toFixed(1)},${((startY + endY) / 2).toFixed(1)}) rotate(${angle.toFixed(1)})" font-size="${options.size || 12}" text-anchor="middle" dy="-3" fill="${DIMENSION_COLOR}" stroke="#fff" stroke-width="3.5" paint-order="stroke">${escapeXml(label)}</text>`,
    );
  }
  // The drawn elements, with the shared hatch pattern renamed to this drawing's own.
  body() {
    const hatch = `url(#hatch${this.id})`;
    return this.elements.join('').split('url(#hatch)').join(hatch);
  }
  toString() {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" font-family="Arial, Helvetica, sans-serif">` +
      `<defs><pattern id="hatch${this.id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#444" stroke-width="1"/></pattern></defs>` +
      `<rect width="${this.width}" height="${this.height}" fill="#fff"/>${this.body()}</svg>`
    );
  }
}

// Arrow head with its tip at (tipX, tipY), pointing against the unit direction (directionX, directionY).
function arrow(svg: Svg, tipX: number, tipY: number, directionX: number, directionY: number, size: number) {
  const perpendicularX = -directionY;
  const perpendicularY = directionX;
  svg.polygon(
    [
      [tipX, tipY],
      [tipX + directionX * size + perpendicularX * size * 0.3, tipY + directionY * size + perpendicularY * size * 0.3],
      [tipX + directionX * size - perpendicularX * size * 0.3, tipY + directionY * size - perpendicularY * size * 0.3],
    ],
    { stroke: DIMENSION_COLOR, fill: DIMENSION_COLOR, strokeWidth: 0.5 },
  );
}

// Chain of dimensions between consecutive positions. axis: { toX, y } for positions along x (drawn at y), or
// { toY, x } for positions along y (drawn at x).
function dimensionChain(
  svg: Svg,
  positions: number[],
  offset: number,
  axis: ChainAxis,
  options: DimensionOptions = {},
) {
  for (let i = 0; i < positions.length - 1; i++) {
    const from = positions[i];
    const to = positions[i + 1];
    const label = svg.formatNumber(to - from);
    if ('toX' in axis) {
      svg.dimension(axis.toX(from), axis.y, axis.toX(to), axis.y, offset, label, options);
    } else {
      svg.dimension(axis.x, axis.toY(from), axis.x, axis.toY(to), offset, label, options);
    }
  }
}

// ================= isometric projection =================
const COS_30 = Math.cos(Math.PI / 6);
const makeIsometric =
  (scale: number, originX: number, originY: number): Projection =>
  (x, y, z) => [originX + (x + y) * COS_30 * scale, originY + ((x - y) * 0.5 - z) * scale];
// Projection that fits the box spanned by `points` into the rectangle (left, top, width, height), centred.
function fitIsometric(points: Point3[], left: number, top: number, width: number, height: number): Projection {
  const unitProjection = makeIsometric(1, 0, 0);
  const projected = points.map((point) => unitProjection(...point));
  const minX = Math.min(...projected.map((point) => point[0]));
  const maxX = Math.max(...projected.map((point) => point[0]));
  const minY = Math.min(...projected.map((point) => point[1]));
  const maxY = Math.max(...projected.map((point) => point[1]));
  const scale = Math.min(width / (maxX - minX), height / (maxY - minY));
  return makeIsometric(
    scale,
    left - minX * scale + (width - (maxX - minX) * scale) / 2,
    top - minY * scale + (height - (maxY - minY) * scale) / 2,
  );
}
// Colour (#rrggbb) made lighter (factor > 1) or darker (factor < 1).
function shade(hex: string, factor: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  const channel = (level: number) => Math.max(0, Math.min(255, Math.round(level * factor)));
  return `#${[channel(red), channel(green), channel(blue)].map((level) => level.toString(16).padStart(2, '0')).join('')}`;
}
// Rectangle in the (y, z) plane.
const rectangleYZ = (y0: number, z0: number, y1: number, z1: number): Polygon => [
  [y0, z0],
  [y1, z0],
  [y1, z1],
  [y0, z1],
];
// Solid made by extruding a (y, z) outline from x0 to x1; only faces turned towards the viewer are drawn.
function prism(
  svg: Svg,
  project: Projection,
  x0: number,
  x1: number,
  outline: Polygon,
  color: string,
  options: { strokeWidth?: number } = {},
) {
  const count = outline.length;
  const lineWidth = options.strokeWidth || 0.9;
  // The outward normal of an edge depends on the direction the outline runs; works for both directions.
  const doubleArea = outline.reduce((sum, point, i) => {
    const next = outline[(i + 1) % count];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0);
  const orientation = doubleArea < 0 ? -1 : 1;
  for (let i = 0; i < count; i++) {
    const from = outline[i];
    const to = outline[(i + 1) % count];
    const deltaY = to[0] - from[0];
    const deltaZ = to[1] - from[1];
    const normalY = deltaZ * orientation;
    const normalZ = -deltaY * orientation;
    if (-normalY + normalZ > 1e-6) {
      const face: Polygon = [
        project(x0, from[0], from[1]),
        project(x1, from[0], from[1]),
        project(x1, to[0], to[1]),
        project(x0, to[0], to[1]),
      ];
      svg.polygon(face, {
        fill: shade(color, Math.abs(normalZ) > Math.abs(normalY) ? 1.08 : 1.0),
        strokeWidth: lineWidth,
      });
    }
  }
  svg.polygon(
    outline.map((point) => project(x1, point[0], point[1])),
    { fill: shade(color, 0.82), strokeWidth: lineWidth },
  );
}
// Part number in a circle.
function callout(svg: Svg, point: Point, number: number) {
  svg.circle(point[0], point[1], 10, { fill: '#fff', stroke: '#c0392b', strokeWidth: 1.4 });
  svg.text(point[0], point[1] + 4.3, number, { size: 12, weight: 'bold', fill: '#c0392b', halo: false });
}
// Exploded view. items: { number, x: [x0, x1], outline (y, z), offset: [x, y, z] (moved out), color }.
// Is solid a in front of solid b for the viewer (who looks from +x, -y and +z)? 1 = yes, -1 = no, 0 = unknown.
// Decided by the first axis along which the two bounding boxes do not overlap.
function inFront(a: PreparedItem, b: PreparedItem) {
  const box = (item: PreparedItem) => {
    const depths = item.outline.map((point) => point[0]);
    const heights = item.outline.map((point) => point[1]);
    return {
      x: [item.x0, item.x1],
      y: [Math.min(...depths), Math.max(...depths)],
      z: [Math.min(...heights), Math.max(...heights)],
    };
  };
  const boxA = box(a);
  const boxB = box(b);
  if (boxA.x[0] >= boxB.x[1]) {
    return 1;
  }
  if (boxB.x[0] >= boxA.x[1]) {
    return -1;
  }
  if (boxA.y[1] <= boxB.y[0]) {
    return 1;
  }
  if (boxB.y[1] <= boxA.y[0]) {
    return -1;
  }
  if (boxA.z[0] >= boxB.z[1]) {
    return 1;
  }
  if (boxB.z[0] >= boxA.z[1]) {
    return -1;
  }
  return 0;
}

// Painter's order: an item is drawn only after every item it is in front of. The centre-based order decides
// between items whose boxes overlap (and breaks any cycle).
function backToFront(items: PreparedItem[]) {
  const remaining = [...items].sort((a, b) => a.order - b.order);
  const ordered: PreparedItem[] = [];
  while (remaining.length) {
    const next =
      remaining.find((item) => remaining.every((other) => other === item || inFront(other, item) !== -1)) ??
      remaining[0];
    ordered.push(next);
    remaining.splice(remaining.indexOf(next), 1);
  }
  return ordered;
}

function explodedView(svg: Svg, project: Projection, items: ExplodedItem[], withCallouts = true) {
  const prepared = items.map((item): PreparedItem => {
    const offset = item.offset || [0, 0, 0];
    const outline = item.outline.map((point): Point => [point[0] + offset[1], point[1] + offset[2]]);
    const centreY = outline.reduce((sum, point) => sum + point[0], 0) / outline.length;
    const centreZ = outline.reduce((sum, point) => sum + point[1], 0) / outline.length;
    const x0 = item.x[0] + offset[0];
    const x1 = item.x[1] + offset[0];
    // drawing order: back to front
    return {
      ...item,
      outline,
      x0,
      x1,
      centre: [(x0 + x1) / 2, centreY, centreZ],
      order: (x0 + x1) / 2 - centreY + centreZ * 0.9,
    };
  });
  prepared.forEach((item) => {
    const offset = item.offset || [0, 0, 0];
    if (offset[0] || offset[1] || offset[2]) {
      svg.line(
        ...project(item.centre[0] - offset[0], item.centre[1] - offset[1], item.centre[2] - offset[2]),
        ...project(...item.centre),
        { stroke: '#888', dash: '5,4', strokeWidth: 0.8 },
      );
    }
  });
  backToFront(prepared).forEach((item) => prism(svg, project, item.x0, item.x1, item.outline, item.color));
  if (withCallouts) {
    prepared.forEach((item) => {
      const depths = item.outline.map((point) => point[0]);
      const heights = item.outline.map((point) => point[1]);
      const minY = Math.min(...depths);
      const maxY = Math.max(...depths);
      const minZ = Math.min(...heights);
      const maxZ = Math.max(...heights);
      let point: Point;
      if (maxZ - minZ <= 60 && item.x1 - item.x0 > 100) {
        point = project((item.x0 + item.x1) / 2, (minY + maxY) / 2, maxZ);
      } else if (item.x1 - item.x0 <= 20) {
        point = project(item.x1, (minY + maxY) / 2, (minZ + maxZ) / 2);
      } else {
        point = project((item.x0 + item.x1) / 2, minY, (minZ + maxZ) / 2);
      }
      callout(svg, point, item.number!); // items drawn with callouts all have a part number
    });
  }
}

// ids: keys of the parts that appear in the legend
const legend = (svg: Svg, x: number, y: number, ids: PartId[], part: Model['part'], t: Translator) => {
  svg.text(x, y, t('legend.heading'), { anchor: 'start', size: 15, weight: 'bold', halo: false });
  ids.forEach((id, index) => {
    const shown = part(id);
    callout(svg, [x + 10, y + 28 + index * 28], shown.number);
    svg.text(
      x + 30,
      y + 33 + index * 28,
      `${shown.quantity}× ${shown.name} — ${shown.length} × ${shown.width} × ${shown.thickness}`,
      { anchor: 'start', size: 14, halo: false },
    );
  });
};

export type { Point3, Projection, DrawOptions, TextOptions, ExplodedItem };
export {
  DIMENSION_COLOR,
  escapeXml,
  Svg,
  arrow,
  dimensionChain,
  makeIsometric,
  fitIsometric,
  shade,
  rectangleYZ,
  prism,
  callout,
  explodedView,
  legend,
};
