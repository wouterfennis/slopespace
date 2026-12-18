// Regenerates example/nl and example/en with the default dimensions. The directories are emptied first, so sheets
// that no longer exist (other page count or sheet count) do not stay behind.
import fs from 'node:fs';
import path from 'node:path';
import { generate } from '../generate.ts';

const ROOT = path.join(import.meta.dirname, '..');
for (const locale of ['nl', 'en']) {
  const outDir = path.join(ROOT, 'example', locale);
  fs.rmSync(outDir, { recursive: true, force: true });
  generate({ configFile: path.join(ROOT, 'dimensions.json'), outDir, locale });
}
