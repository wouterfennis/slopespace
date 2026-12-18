// Writes the logo files in docs/branding from the mark in site/logo.ts and the outlined name in
// docs/branding/wordmark.json. Usage: npm run logo. A test fails when the committed files are out of date.
import fs from 'node:fs';
import path from 'node:path';
import { COLORS, geometry, SVG_ATTRS } from '../site/logo.ts';
import type { Paint } from '../site/logo.ts';

const DIR = path.join(import.meta.dirname, '..', 'docs', 'branding');
const NAME = 'Slopespace';
const HEIGHT = 48;
const DISPLAY_SCALE = 1.5; // default display size in a README: 72 px high

// Adaptive colours: light by default, dark with prefers-color-scheme (works for <img> on GitHub).
const STYLE = `
  <style>
    .ink-stroke { stroke: ${COLORS.light.ink}; }
    .ink-fill { fill: ${COLORS.light.ink}; }
    .wood-stroke { stroke: ${COLORS.light.wood}; }
    @media (prefers-color-scheme: dark) {
      .ink-stroke { stroke: ${COLORS.dark.ink}; }
      .ink-fill { fill: ${COLORS.dark.ink}; }
      .wood-stroke { stroke: ${COLORS.dark.wood}; }
    }
  </style>`;
const paint: Paint = (role, property) => `class="${role}-${property}"`;

function svg(width: number, body: string): string {
  const size = ` width="${width * DISPLAY_SCALE}" height="${HEIGHT * DISPLAY_SCALE}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${HEIGHT}"${size} ${SVG_ATTRS} role="img" aria-label="${NAME} logo">
  <title>${NAME}</title>${STYLE}${geometry(paint, 'handles')}${body}
</svg>
`;
}

function buildLogo(): Record<string, string> {
  // The outlined name: width of the lockup and the path of the letters.
  const wordmark: { width: number; d: string } = JSON.parse(fs.readFileSync(path.join(DIR, 'wordmark.json'), 'utf8'));
  return {
    'logo-mark.svg': svg(HEIGHT, ''),
    'logo-lockup.svg': svg(wordmark.width, `\n  <path class="ink-fill" d="${wordmark.d}" stroke="none"/>`),
  };
}

if (import.meta.main) {
  for (const [name, content] of Object.entries(buildLogo())) {
    fs.writeFileSync(path.join(DIR, name), content);
  }
  console.log(`Logo written to ${path.relative(process.cwd(), DIR)}`);
}

export { buildLogo, DIR };
