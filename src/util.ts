import type { Polygon } from './types.ts';

// Tolerance (mm) for comparing coordinates computed in floating point: closer than this counts as equal.
const EPSILON = 1e-6;

/** A plain object read from JSON or a form, before it is known what is in it. */
type Tree = { [key: string]: unknown };

// Area of a polygon (shoelace formula).
const area = (points: Polygon): number => {
  let doubleArea = 0;
  for (let i = 0; i < points.length; i++) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    doubleArea += current[0] * next[1] - next[0] * current[1];
  }
  return Math.abs(doubleArea) / 2;
};

// Value at a dotted key path such as 'slides.lengthLower'; undefined when a level is missing or not an object.
const getAtPath = (object: unknown, keyPath: string): unknown =>
  keyPath.split('.').reduce<unknown>((level, key) => (level as Tree | null | undefined)?.[key], object);

// Sets the value at a dotted key path, creating the levels in between.
function setAtPath(object: object, keyPath: string, value: unknown): void {
  const keys = keyPath.split('.');
  const last = keys.pop() as string;
  let level = object as Tree;
  for (const key of keys) {
    level[key] ??= {};
    level = level[key] as Tree;
  }
  level[last] = value;
}

export type { Tree };
export { area, getAtPath, setAtPath, EPSILON };
