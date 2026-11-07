'use strict';
// ================= page frame =================
const PW = 1485,
  PH = 1050;
// Register van bladen: elke bladmodule roept addPage aan, de volgorde van aanroepen is de volgorde in het boek.
function maakRegister() {
  const pages = [];
  const addPage = (title, scale, draw) => pages.push({ title, scale, draw });
  return { pages, addPage };
}
function frame(svg, title, scale, idx, total, datum) {
  svg.rect(12, 12, PW - 24, PH - 24, { sw: 1.5 });
  const bw = 440,
    bh = 66,
    bx = PW - 12 - bw,
    by = PH - 12 - bh;
  svg.rect(bx, by, bw, bh, { sw: 1.2, fill: '#fff' });
  svg.line(bx, by + 24, bx + bw, by + 24, { sw: 0.8 });
  svg.text(bx + 8, by + 17, 'Ladeblok knieschot — ' + title, {
    anchor: 'start',
    size: 14,
    weight: 'bold',
    halo: false,
  });
  svg.text(bx + 8, by + 42, 'Alle maten in mm · 18 mm en 9 mm multiplex · schroefverbindingen', {
    anchor: 'start',
    size: 11.5,
    halo: false,
  });
  svg.text(bx + 8, by + 59, 'Schaal ' + scale + ' · ' + datum, {
    anchor: 'start',
    size: 11.5,
    halo: false,
  });
  svg.text(bx + bw - 8, by + 59, `Blad ${idx}/${total}`, { anchor: 'end', size: 12, weight: 'bold', halo: false });
}
const COL = { ply: '#e6cf9f', ply2: '#d9bd86', front: '#c9a46a', back: '#d8c9a8' };

module.exports = { PW, PH, maakRegister, frame, COL };
