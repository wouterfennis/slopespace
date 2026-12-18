// The Slopespace mark: the profile of a sloped roof (wood) over two stepped drawers on the floor (ink). The single
// definition for the website header, the drawing book (title block and text pages) and the README files in docs/branding (scripts/build-logo.ts).
// Geometry on a 48 x 48 grid; the handles are cut out of the drawers, so the background shows through.

/** Attributes that colour a part of the mark. */
type Paint = (role: 'ink' | 'wood', property: 'stroke' | 'fill') => string;

// The same colours as the website palette (site/server.ts): ink is the text colour, wood the accent.
const COLORS = {
  light: { ink: '#222', wood: '#8a5a2b' },
  dark: { ink: '#eee', wood: '#d9a066' },
};

// `paint(role)` returns the attributes that colour a part: fixed colours or a CSS class.
function geometry(paint: Paint, maskId: string): string {
  return `
  <mask id="${maskId}"><rect width="48" height="48" fill="#fff"/><path d="M9 33.5 h5 M9 21.25 h3" stroke="#000" stroke-width="2.5"/></mask>
  <path d="M5 6 L43 40" ${paint('wood', 'stroke')} stroke-width="5"/>
  <path d="M5 42 H43" ${paint('ink', 'stroke')} stroke-width="3"/>
  <g mask="url(#${maskId})">
    <rect x="5" y="29" width="22" height="9" rx="2" ${paint('ink', 'fill')}/>
    <rect x="5" y="17" width="11" height="8.5" rx="2" ${paint('ink', 'fill')}/>
  </g>`;
}

const SVG_ATTRS = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';

// Inline mark for the website: coloured by the page's CSS variables, so it follows its light and dark mode.
function inlineMark(label: string): string {
  const paint: Paint = (role, property) => `style="${property}:var(--${role === 'wood' ? 'acc' : 'fg'})"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="40" height="40" ${SVG_ATTRS} role="img" aria-label="${label}">${geometry(paint, 'slopespace-handles')}\n</svg>`;
}

/** Where and how to draw the mark on paper. */
interface PrintMarkOptions {
  size: number;
  /** Must be unique within the document: the book inlines every sheet in one HTML file. */
  maskId: string;
  label: string;
  /** Position when nested in a drawing. */
  x?: number;
  y?: number;
  /** Class when standalone. */
  className?: string;
}

// Mark in the fixed light colours, for paper: the title block of the drawing sheets and the text pages of the book.
function printMark({ size, maskId, label, x, y, className }: PrintMarkOptions): string {
  const paint: Paint = (role, property) => `${property}="${COLORS.light[role]}"`;
  const position = x === undefined ? '' : ` x="${x}" y="${y}"`;
  const classAttribute = className ? ` class="${className}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg"${position}${classAttribute} viewBox="0 0 48 48" width="${size}" height="${size}" ${SVG_ATTRS} role="img" aria-label="${label}">${geometry(paint, maskId)}\n</svg>`;
}

export type { Paint, PrintMarkOptions };
export { COLORS, geometry, SVG_ATTRS, inlineMark, printMark };
