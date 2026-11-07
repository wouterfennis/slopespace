'use strict';
const { config, IN, VLAK, SLOW, SUP, GCLR, SWd, SHt } = require('./config');

// Afkortingen in dit bestand:
//   kast        - afgeleide maten van de kast en de twee laden (W breedte, H hoogte, inW binnenbreedte, boxW ladebak)
//   DIKTE / DIKTE_9 - plaatdikte 18 en 9 mm
//   helling     - hoeveel de dakschuin naar achteren opschuift per mm hoogte (dy per dz)
//   yo(z), yi(z) - achterwand: buitenvlak en binnenvlak op hoogte z (diepte vanaf de kastvoorkant)
//   OX*/OYT/OYF/OZ* - randen van de inbouwruimte; OYT = diepte plafond bovenaan, OYF = diepte op de vloer
// ================= geometry (x breedte, y diepte vanaf kastvoorkant, z hoogte vanaf kastbodem) =================
const DIKTE = 18,
  DIKTE_9 = 9;
const helling = (IN.D - VLAK) / IN.H; // dy per dz van de dakschuin
const ANG = (Math.atan(1 / helling) * 180) / Math.PI;
const BEVEL = 90 - ANG; // kantelhoek zaagblad voor de afgeschuinde achterkanten (bodem, schot, bovenblad)
const DICHTHEID = 680; // kg/m³ multiplex
const AANGENOMEN_INHOUD_KG = [10, 20]; // aangenomen gewicht kleding in een lade (laag, hoog)
const GELEIDER_HOOGTE = 45;
const OX0 = -2,
  OZ0 = -1,
  OYF = IN.D - 18,
  OYT = VLAK - 18,
  OX1 = IN.B - 2,
  OZ1 = IN.H - 1; // inbouwruimte-rand (y vanaf kastvoorkant; voorpaneel y=-18)
const PHk = Math.round(9 * Math.hypot(1, helling)); // horizontale dikte van de 9 mm schuine achterwand
const roofY = (z) => OYT + (OZ1 - z) * helling; // plafondlijn
const yo = (z) => roofY(z) - 3; // buitenvlak achterwand (3 mm onder plafond)
const yi = (z) => yo(z) - PHk; // binnenvlak achterwand
const zlim = (u) => OZ1 - (u + 10 - yi(OZ1)) / helling; // hoogste punt voor ladezij op diepte u (10 mm speling)

// Hoogte-verlies ladebak t.o.v. vak: 10 mm speling onder (zie kast.low.z) + 21 mm boven (aanname uit het oorspronkelijke ontwerp).
const LADE_HOOGTEVERLIES = 31;
const kast = { W: IN.B - 4, H: IN.H - 2, clr: GCLR };
kast.inW = kast.W - 2 * DIKTE;
kast.boxW = kast.inW - 2 * kast.clr;
kast.compLow = config.indeling.hoogteOnderVak;
kast.compUp = kast.H - 3 * DIKTE - kast.compLow;
kast.shelf0 = DIKTE + kast.compLow;
kast.shelf1 = kast.shelf0 + DIKTE;
// Langste geleider (mm) waarbij de achterkant van de lade nog minstens GELEIDER_HOOGTE hoog is.
const maxGeleiderLengte = (zs) => Math.floor((OZ1 - zs - GELEIDER_HOOGTE) * helling - 10 + yi(OZ1));
function mkDrawer(D, z, comp, name) {
  const cfgVeld = name === 'onder' ? 'geleiders.lengteOnder' : 'geleiders.lengteBoven';
  const d = { D, z, comp, name };
  d.tot = comp - LADE_HOOGTEVERLIES;
  d.Hf = d.tot - DIKTE_9;
  d.zs = z + DIKTE_9;
  d.zt = d.zs + GELEIDER_HOOGTE;
  if (d.Hf < GELEIDER_HOOGTE)
    throw new Error(
      `maten.json: het ${name}ste vak (${comp} mm) is te laag voor een lade met geleider ` +
        `(ladevoorkant ${d.Hf} mm, minimaal ${GELEIDER_HOOGTE} mm); vergroot de inbouwhoogte of pas indeling.hoogteOnderVak aan`,
    );
  const hbRaw = zlim(D) - d.zs;
  d.hb = Math.floor(hbRaw / 5) * 5;
  if (d.hb < GELEIDER_HOOGTE)
    throw new Error(
      `maten.json: "${cfgVeld}" (${D} mm) is te lang voor de ${name}ste lade; ` +
        `door de dakhelling is maximaal ${maxGeleiderLengte(d.zs)} mm mogelijk (achterhoogte ${hbRaw.toFixed(1)} mm)`,
    );
  d.u1 = D - (d.Hf - d.hb) * helling;
  if (d.u1 < 0)
    throw new Error(
      `maten.json: de ${name}ste lade krijgt een ongeldige vorm (schuine zijde komt ${(-d.u1).toFixed(1)} mm voor de voorkant uit); verkort "${cfgVeld}" of vergroot het vak`,
    );
  d.batt =
    d.D > 500
      ? [1, 2].map((i) => Math.round((DIKTE + ((D - 2 * DIKTE) * i) / 3) / 5) * 5)
      : [Math.round((DIKTE + (D - 2 * DIKTE) / 2) / 5) * 5];
  return d;
}
kast.low = mkDrawer(SLOW, DIKTE + 10, kast.compLow, 'onder');
kast.up = mkDrawer(SUP, kast.shelf1 + 10, kast.compUp, 'boven');
const fh = Math.round((kast.shelf0 + kast.shelf1) / 2 - 1.5 + 0.5);
kast.fLow = { z0: 0, h: fh };
kast.fUp = { z0: fh + 3, h: kast.H - fh - 3 };
if (kast.fLow.h + 3 + kast.fUp.h !== kast.H)
  throw new Error(
    `interne controle: voorpanelen (${kast.fLow.h} + 3 + ${kast.fUp.h}) vullen de kasthoogte ${kast.H} niet; controleer indeling.hoogteOnderVak`,
  );
if (Math.abs(kast.fLow.h + 1.5 - (kast.shelf0 + kast.shelf1) / 2) > 1)
  throw new Error(
    `interne controle: de voeg tussen de voorpanelen (op ${kast.fLow.h + 1.5} mm) ligt niet op het midden van het tussenschot (${(kast.shelf0 + kast.shelf1) / 2} mm)`,
  );
const hx = [kast.W / 4, (kast.W * 3) / 4];
const BFL = kast.boxW - 2 * DIKTE,
  BFP = Math.min(185, (BFL - 200) / 7);
if (BFL <= 200 || BFP <= 0)
  throw new Error('maten.json: inbouwruimte.breedte is te klein voor de ladebak (binnenbreedte ' + BFL + ' mm)');
const boxFrontU = Array.from({ length: 8 }, (_, i) => (BFL - 7 * BFP) / 2 + BFP * i);
const rowsAt = (zm) => {
  const d = yi(zm);
  const n = d > 600 ? 5 : d > 300 ? 3 : 2;
  const m = d > 300 ? 50 : 12;
  return Array.from({ length: n }, (_, i) => m + (i * (d - 2 * m)) / (n - 1));
};
const jointZ = [9, (kast.shelf0 + kast.shelf1) / 2, kast.H - 9];
const crow = (H) => {
  if (H <= 70) return [Math.round(H * 0.25), Math.round(H * 0.75)];
  const n = Math.max(2, Math.round((H - 50) / 90) + 1); // minstens 2 rijen: anders deling door nul
  return Array.from({ length: n }, (_, i) => 25 + (i * (H - 50)) / (n - 1));
};
const fmt = (n) => {
  let s = (Math.round(n * 10) / 10).toString();
  return s.replace('.', ',');
};
const area = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
};

// ================= parts =================
const sidePoly = [
  [0, 0],
  [yi(kast.H), 0],
  [yi(0), kast.H],
  [0, kast.H],
]; // (u, v van boven)
const dsPoly = (d) => [
  [0, d.Hf],
  [d.D, d.Hf],
  [d.D, d.Hf - d.hb],
  [d.u1, 0],
  [0, 0],
];
const backLen = kast.H * Math.hypot(1, helling);
const parts = [
  {
    n: 1,
    name: 'Zijwand kast',
    qty: 2,
    L: Math.round(yi(0)),
    W: kast.H,
    t: 18,
    mat: 'multiplex 18',
    poly: sidePoly,
    note:
      'Trapezium: ' +
      Math.round(yi(0)) +
      ' onder, ' +
      Math.round(yi(kast.H)) +
      ' boven, ' +
      kast.H +
      ' hoog; links/rechts gespiegeld',
  },
  {
    n: 2,
    name: 'Bovenblad kast',
    qty: 1,
    L: kast.inW,
    W: Math.round(yi(kast.H - DIKTE)),
    t: 18,
    mat: 'multiplex 18',
    note: 'Achterkant onder ' + fmt(BEVEL) + '° afgeschuind; bovenzijde ' + Math.round(yi(kast.H)) + ' diep',
  },
  {
    n: 3,
    name: 'Bodem kast',
    qty: 1,
    L: kast.inW,
    W: Math.round(yi(0)),
    t: 18,
    mat: 'multiplex 18',
    note: 'Achterkant onder ' + fmt(BEVEL) + '° afgeschuind; bovenzijde ' + Math.round(yi(18)) + ' diep',
  },
  {
    n: 4,
    name: 'Tussenschot kast',
    qty: 1,
    L: kast.inW,
    W: Math.round(yi(kast.shelf0)),
    t: 18,
    mat: 'multiplex 18',
    note: 'Achterkant onder ' + fmt(BEVEL) + '° afgeschuind; bovenzijde ' + Math.round(yi(kast.shelf1)) + ' diep',
  },
  {
    n: 5,
    name: 'Voorpaneel onderste lade',
    qty: 1,
    L: kast.W,
    W: kast.fLow.h,
    t: 18,
    mat: 'multiplex 18',
    note: 'Nerf horizontaal',
    noRot: true,
  },
  {
    n: 6,
    name: 'Voorpaneel bovenste lade',
    qty: 1,
    L: kast.W,
    W: kast.fUp.h,
    t: 18,
    mat: 'multiplex 18',
    note: 'Nerf horizontaal',
    noRot: true,
  },
  {
    n: 7,
    name: 'Achterwand (helft, schuin)',
    qty: 2,
    L: kast.W / 2,
    W: Math.ceil(backLen / 5) * 5,
    t: 9,
    mat: 'multiplex 9',
    note: 'Haaks gezaagd; onderkant na montage gelijk zagen met vloer',
  },
  {
    n: 8,
    name: 'Ladezijde onder',
    qty: 2,
    L: kast.low.D,
    W: kast.low.Hf,
    t: 18,
    mat: 'multiplex 18',
    poly: dsPoly(kast.low),
    note: 'Vijfhoek, zie tekening',
  },
  {
    n: 9,
    name: 'Lade voorpaneel onder',
    qty: 1,
    L: kast.boxW - 2 * DIKTE,
    W: kast.low.Hf,
    t: 18,
    mat: 'multiplex 18',
    note: '',
  },
  {
    n: 10,
    name: 'Lade achterpaneel onder',
    qty: 1,
    L: kast.boxW - 2 * DIKTE,
    W: kast.low.hb,
    t: 18,
    mat: 'multiplex 18',
    note: 'Laag achterpaneel',
  },
  {
    n: 11,
    name: 'Ladezijde boven',
    qty: 2,
    L: kast.up.D,
    W: kast.up.Hf,
    t: 18,
    mat: 'multiplex 18',
    poly: dsPoly(kast.up),
    note: 'Vijfhoek, zie tekening',
  },
  {
    n: 12,
    name: 'Lade voorpaneel boven',
    qty: 1,
    L: kast.boxW - 2 * DIKTE,
    W: kast.up.Hf,
    t: 18,
    mat: 'multiplex 18',
    note: '',
  },
  {
    n: 13,
    name: 'Lade achterpaneel boven',
    qty: 1,
    L: kast.boxW - 2 * DIKTE,
    W: kast.up.hb,
    t: 18,
    mat: 'multiplex 18',
    note: 'Laag achterpaneel',
  },
  {
    n: 14,
    name: 'Ladebodem onder',
    qty: 1,
    L: kast.boxW,
    W: kast.low.D,
    t: 9,
    mat: 'multiplex 9',
    note: 'Onder de zijkanten geschroefd',
  },
  {
    n: 15,
    name: 'Ladebodem boven',
    qty: 1,
    L: kast.boxW,
    W: kast.up.D,
    t: 9,
    mat: 'multiplex 9',
    note: 'Onder de zijkanten geschroefd',
  },
  {
    n: 16,
    name: 'Verstijvingslat ladebodem',
    qty: kast.low.batt.length + kast.up.batt.length,
    L: kast.boxW - 2 * DIKTE,
    W: 40,
    t: 18,
    mat: 'multiplex 18',
    note: kast.low.batt.length + ' in onderste lade, ' + kast.up.batt.length + ' in bovenste; op de kant',
  },
];
const onderdeel = (n) => parts.find((p) => p.n === n);

// Past elk onderdeel op de plaat? (bounding box; trapezium-paren worden in plaatindeling.js apart gecontroleerd)
parts.forEach((p) => {
  const [kort, lang] = [SHt, SWd].sort((a, b) => a - b);
  const [pk, pl] = [p.L, p.W].sort((a, b) => a - b);
  if (pk > kort || pl > lang)
    throw new Error(
      `maten.json: onderdeel ${p.n} (${p.name}, ${fmt(p.L)} × ${fmt(p.W)} mm) past niet op een plaat van ${SWd} × ${SHt} mm`,
    );
});

module.exports = {
  DIKTE,
  DIKTE_9,
  helling,
  ANG,
  BEVEL,
  DICHTHEID,
  AANGENOMEN_INHOUD_KG,
  GELEIDER_HOOGTE,
  maxGeleiderLengte,
  OX0,
  OZ0,
  OYF,
  OYT,
  OX1,
  OZ1,
  PHk,
  roofY,
  yo,
  yi,
  zlim,
  LADE_HOOGTEVERLIES,
  kast,
  mkDrawer,
  fh,
  hx,
  BFL,
  BFP,
  boxFrontU,
  rowsAt,
  jointZ,
  crow,
  fmt,
  area,
  sidePoly,
  dsPoly,
  backLen,
  parts,
  onderdeel,
};
