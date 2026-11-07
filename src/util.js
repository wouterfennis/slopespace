'use strict';

// Getal met maximaal 1 decimaal en decimale komma.
const fmt = (n) => (Math.round(n * 10) / 10).toString().replace('.', ',');

// Oppervlak van een polygoon (formule van Gauss).
const area = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
};

module.exports = { fmt, area };
