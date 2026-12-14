'use strict';

// Area of a polygon (shoelace formula).
const area = (points) => {
  let doubleArea = 0;
  for (let i = 0; i < points.length; i++) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    doubleArea += current[0] * next[1] - next[0] * current[1];
  }
  return Math.abs(doubleArea) / 2;
};

// Value at a dotted key path such as 'slides.lengthLower'; undefined when a level is missing or not an object.
const getAtPath = (object, keyPath) => keyPath.split('.').reduce((level, key) => level?.[key], object);

// Sets the value at a dotted key path, creating the levels in between.
function setAtPath(object, keyPath, value) {
  const keys = keyPath.split('.');
  const last = keys.pop();
  keys.reduce((level, key) => (level[key] ??= {}), object)[last] = value;
}

module.exports = { area, getAtPath, setAtPath };
