// Helpers for the tests: run the generator as a separate process, with its own dimensions and a temporary output directory.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Tree } from '../src/util.ts';
import type { Dimensions } from '../src/types.ts';

/** A change to the default dimensions: [dotted key path, new value]. */
type Change = [keyPath: string, value: unknown];

const ROOT = path.join(import.meta.dirname, '..');
const DEFAULTS: Dimensions = JSON.parse(fs.readFileSync(path.join(ROOT, 'dimensions.json'), 'utf8'));

// Copy of the default dimensions with changes: dimensions(['slides.lengthUpper', 320])
function dimensions(...changes: Change[]): Dimensions {
  const config: Dimensions = JSON.parse(JSON.stringify(DEFAULTS));
  for (const [keyPath, value] of changes) {
    const keys = keyPath.split('.');
    const last = keys.pop() as string;
    keys.reduce((level: Tree, key) => level[key] as Tree, config as unknown as Tree)[last] = value;
  }
  return config;
}

// Runs the generator; returns { status, stdout, stderr, outDir, cleanUp }. outDir is the temporary output directory.
function generate(config: unknown, extraArgs: string[] = [], env: Record<string, string> = {}) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopespace-'));
  const configFile = path.join(tempDir, 'dimensions.json');
  const outDir = path.join(tempDir, 'out');
  fs.writeFileSync(configFile, JSON.stringify(config));
  const result = spawnSync(process.execPath, [path.join(ROOT, 'generate.ts'), configFile, outDir, ...extraArgs], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    outDir,
    cleanUp: () => fs.rmSync(tempDir, { recursive: true, force: true }),
  };
}

const files = (dir: string, extension: string) => fs.readdirSync(dir).filter((file) => file.endsWith(extension));

export type { Change };
export { ROOT, dimensions, generate, files };
