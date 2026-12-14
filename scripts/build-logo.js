'use strict';
// Writes the logo files in docs/branding from the mark in site/logo.js and the outlined name in
// docs/branding/wordmark.json. Usage: npm run logo. A test fails when the committed files are out of date.
const fs = require('node:fs');
const path = require('node:path');
const { COLORS, geometry, SVG_ATTRS } = require('../site/logo');

const DIR = path.join(__dirname, '..', 'docs', 'branding');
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
const paint = (role, property) => `class="${role}-${property}"`;

function svg(width, body) {
  const size = ` width="${width * DISPLAY_SCALE}" height="${HEIGHT * DISPLAY_SCALE}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${HEIGHT}"${size} ${SVG_ATTRS} role="img" aria-label="${NAME} logo">
  <title>${NAME}</title>${STYLE}${geometry(paint, 'handles')}${body}
</svg>
`;
}

function buildLogo() {
  const wordmark = JSON.parse(fs.readFileSync(path.join(DIR, 'wordmark.json'), 'utf8'));
  return {
    'logo-mark.svg': svg(HEIGHT, ''),
    'logo-lockup.svg': svg(wordmark.width, `\n  <path class="ink-fill" d="${wordmark.d}" stroke="none"/>`),
  };
}

if (require.main === module) {
  for (const [name, content] of Object.entries(buildLogo())) {
    fs.writeFileSync(path.join(DIR, name), content);
  }
  console.log(`Logo written to ${path.relative(process.cwd(), DIR)}`);
}

module.exports = { buildLogo, DIR };
