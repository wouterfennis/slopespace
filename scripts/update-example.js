'use strict';
// Regenerates example/nl and example/en with the default dimensions. The directories are emptied first, so sheets
// that no longer exist (other page count or sheet count) do not stay behind.
const fs = require('node:fs');
const path = require('node:path');
const { generate } = require('../generate');

const ROOT = path.join(__dirname, '..');
for (const locale of ['nl', 'en']) {
  const outDir = path.join(ROOT, 'example', locale);
  fs.rmSync(outDir, { recursive: true, force: true });
  generate({ configFile: path.join(ROOT, 'dimensions.json'), outDir, locale });
}
