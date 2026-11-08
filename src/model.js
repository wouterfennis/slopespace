'use strict';
const {
  THICKNESS,
  THICKNESS_9,
  SIDE_CLEARANCE,
  HEIGHT_CLEARANCE,
  BACK_PANEL_CLEARANCE,
  GAP,
  SLIDE_HEIGHT,
  DRAWER_CLEARANCE_BOTTOM,
  DRAWER_HEIGHT_LOSS,
  DRAWER_SIDE_CLEARANCE,
  DENSITY,
  ASSUMED_CONTENTS_KG,
} = require('./constants');
const { fmt } = require('./util');

// All derived dimensions and parts for the given input (see config.js: makeCfg).
function buildModel(cfg) {
  const { config, IN, FLAT_DEPTH, SLIDE_LENGTH_LOWER, SLIDE_LENGTH_UPPER, SLIDE_CLEARANCE, SHEET_LENGTH, SHEET_WIDTH } =
    cfg;

  // Abbreviations in this file:
  // parts       - parts with a key (id); the number n follows the order. Use part(id) and nr(id).
  // cabinet     - derived dimensions of the cabinet and the two drawers (W width, H height, inW inner width, boxW drawer box)
  // THICKNESS / THICKNESS_9 - sheet thickness 18 and 9 mm
  // slope       - how far the sloped roof moves backwards per mm of height (dy per dz)
  // yo(z), yi(z) - back panel: outer face and inner face at height z (depth from the cabinet front)
  // OX*/OYT/OYF/OZ* - edges of the installation space; OYT = ceiling depth at the top, OYF = depth at the floor
  // ================= geometry (x width, y depth from the cabinet front, z height from the cabinet base) =================
  const slope = (IN.D - FLAT_DEPTH) / IN.H; // dy per dz of the sloped roof
  const ANG = (Math.atan(1 / slope) * 180) / Math.PI;
  const BEVEL = 90 - ANG; // saw blade tilt angle for the bevelled back edges (base, divider, top)
  const OX0 = -SIDE_CLEARANCE,
    OZ0 = -HEIGHT_CLEARANCE / 2,
    OYF = IN.D - 18,
    OYT = FLAT_DEPTH - 18,
    OX1 = IN.B - SIDE_CLEARANCE,
    OZ1 = IN.H - HEIGHT_CLEARANCE / 2; // edge of the installation space (y from the cabinet front; front panel y=-18)
  const PHk = Math.round(9 * Math.hypot(1, slope)); // horizontal thickness of the 9 mm sloped back panel
  const roofY = (z) => OYT + (OZ1 - z) * slope; // ceiling line
  const yo = (z) => roofY(z) - BACK_PANEL_CLEARANCE; // outer face of the back panel
  const yi = (z) => yo(z) - PHk; // inner face of the back panel
  const zlim = (u) => OZ1 - (u + DRAWER_SIDE_CLEARANCE - yi(OZ1)) / slope; // highest point for the drawer side at depth u

  const cabinet = { W: IN.B - 2 * SIDE_CLEARANCE, H: IN.H - HEIGHT_CLEARANCE, clr: SLIDE_CLEARANCE };
  cabinet.inW = cabinet.W - 2 * THICKNESS;
  cabinet.boxW = cabinet.inW - 2 * cabinet.clr;
  cabinet.compLow = config.layout.lowerCompartmentHeight;
  cabinet.compUp = cabinet.H - 3 * THICKNESS - cabinet.compLow;
  cabinet.shelf0 = THICKNESS + cabinet.compLow;
  cabinet.shelf1 = cabinet.shelf0 + THICKNESS;
  // Longest slide (mm) for which the back of the drawer is still at least SLIDE_HEIGHT high.
  const maxSlideLength = (zs) => Math.floor((OZ1 - zs - SLIDE_HEIGHT) * slope - DRAWER_SIDE_CLEARANCE + yi(OZ1));
  function mkDrawer(D, z, comp, name) {
    const configField = name === 'onder' ? 'slides.lengthLower' : 'slides.lengthUpper';
    const d = { D, z, comp, name };
    d.to = comp - DRAWER_HEIGHT_LOSS;
    d.Hf = d.to - THICKNESS_9;
    d.zs = z + THICKNESS_9;
    d.zt = d.zs + SLIDE_HEIGHT;
    if (d.Hf < SLIDE_HEIGHT)
      throw new Error(
        `dimensions.json: het ${name}ste vak (${comp} mm) is te laag voor een lade met geleider ` +
          `(ladevoorkant ${d.Hf} mm, minimaal ${SLIDE_HEIGHT} mm); vergroot de inbouwhoogte of pas layout.lowerCompartmentHeight aan`,
      );
    const hbRaw = zlim(D) - d.zs;
    d.hb = Math.floor(hbRaw / 5) * 5;
    if (d.hb < SLIDE_HEIGHT)
      throw new Error(
        `dimensions.json: "${configField}" (${D} mm) is te lang voor de ${name}ste lade; ` +
          `door de dakhelling is maximaal ${maxSlideLength(d.zs)} mm mogelijk (achterhoogte ${hbRaw.toFixed(1)} mm)`,
      );
    d.u1 = D - (d.Hf - d.hb) * slope;
    if (d.u1 < 0)
      throw new Error(
        `dimensions.json: de ${name}ste lade krijgt een ongeldige vorm (schuine zijde komt ${(-d.u1).toFixed(1)} mm voor de voorkant uit); verkort "${configField}" of vergroot het vak`,
      );
    d.batt =
      d.D > 500
        ? [1, 2].map((i) => Math.round((THICKNESS + ((D - 2 * THICKNESS) * i) / 3) / 5) * 5)
        : [Math.round((THICKNESS + (D - 2 * THICKNESS) / 2) / 5) * 5];
    return d;
  }
  cabinet.low = mkDrawer(SLIDE_LENGTH_LOWER, THICKNESS + DRAWER_CLEARANCE_BOTTOM, cabinet.compLow, 'onder');
  cabinet.up = mkDrawer(SLIDE_LENGTH_UPPER, cabinet.shelf1 + DRAWER_CLEARANCE_BOTTOM, cabinet.compUp, 'boven');
  const fh = Math.round((cabinet.shelf0 + cabinet.shelf1) / 2 - GAP / 2 + 0.5);
  cabinet.fLow = { z0: 0, h: fh };
  cabinet.fUp = { z0: fh + GAP, h: cabinet.H - fh - GAP };
  if (cabinet.fLow.h + GAP + cabinet.fUp.h !== cabinet.H)
    throw new Error(
      `interne controle: voorpanelen (${cabinet.fLow.h} + ${GAP} + ${cabinet.fUp.h}) vullen de kasthoogte ${cabinet.H} niet; controleer layout.lowerCompartmentHeight`,
    );
  if (Math.abs(cabinet.fLow.h + GAP / 2 - (cabinet.shelf0 + cabinet.shelf1) / 2) > 1)
    throw new Error(
      `interne controle: de voeg tussen de voorpanelen (op ${cabinet.fLow.h + GAP / 2} mm) ligt niet op het midden van het tussenschot (${(cabinet.shelf0 + cabinet.shelf1) / 2} mm)`,
    );
  const hx = [cabinet.W / 4, (cabinet.W * 3) / 4];
  const BFL = cabinet.boxW - 2 * THICKNESS,
    BFP = Math.min(185, (BFL - 200) / 7);
  if (BFL <= 200 || BFP <= 0)
    throw new Error('dimensions.json: installation.width is te klein voor de ladebak (binnenbreedte ' + BFL + ' mm)');
  const boxFrontU = Array.from({ length: 8 }, (_, i) => (BFL - 7 * BFP) / 2 + BFP * i);
  const rowsAt = (zm) => {
    const d = yi(zm);
    const n = d > 600 ? 5 : d > 300 ? 3 : 2;
    const m = d > 300 ? 50 : 12;
    return Array.from({ length: n }, (_, i) => m + (i * (d - 2 * m)) / (n - 1));
  };
  const jointZ = [9, (cabinet.shelf0 + cabinet.shelf1) / 2, cabinet.H - 9];
  const crow = (H) => {
    if (H <= 70) return [Math.round(H * 0.25), Math.round(H * 0.75)];
    const n = Math.max(2, Math.round((H - 50) / 90) + 1); // at least 2 rows: otherwise division by zero
    return Array.from({ length: n }, (_, i) => 25 + (i * (H - 50)) / (n - 1));
  };
  // ================= parts =================
  const sidePoly = [
    [0, 0],
    [yi(cabinet.H), 0],
    [yi(0), cabinet.H],
    [0, cabinet.H],
  ]; // (u, v from the top)
  const dsPoly = (d) => [
    [0, d.Hf],
    [d.D, d.Hf],
    [d.D, d.Hf - d.hb],
    [d.u1, 0],
    [0, 0],
  ];
  const backLen = cabinet.H * Math.hypot(1, slope);
  const parts = [
    {
      id: 'sideWall',
      pairEdge: [1, 2], // two pieces from one rectangle: saw line = edge from point 1 to point 2
      name: 'Zijwand kast',
      qty: 2,
      L: Math.round(yi(0)),
      W: cabinet.H,
      t: 18,
      mat: 'multiplex 18',
      poly: sidePoly,
      note:
        'Trapezium: ' +
        Math.round(yi(0)) +
        ' onder, ' +
        Math.round(yi(cabinet.H)) +
        ' boven, ' +
        cabinet.H +
        ' hoog; links/rechts gespiegeld',
    },
    {
      id: 'top',
      name: 'Bovenblad kast',
      qty: 1,
      L: cabinet.inW,
      W: Math.round(yi(cabinet.H - THICKNESS)),
      t: 18,
      mat: 'multiplex 18',
      note: 'Achterkant onder ' + fmt(BEVEL) + '° afgeschuind; bovenzijde ' + Math.round(yi(cabinet.H)) + ' diep',
    },
    {
      id: 'base',
      name: 'Bodem kast',
      qty: 1,
      L: cabinet.inW,
      W: Math.round(yi(0)),
      t: 18,
      mat: 'multiplex 18',
      note: 'Achterkant onder ' + fmt(BEVEL) + '° afgeschuind; bovenzijde ' + Math.round(yi(18)) + ' diep',
    },
    {
      id: 'divider',
      name: 'Tussenschot kast',
      qty: 1,
      L: cabinet.inW,
      W: Math.round(yi(cabinet.shelf0)),
      t: 18,
      mat: 'multiplex 18',
      note: 'Achterkant onder ' + fmt(BEVEL) + '° afgeschuind; bovenzijde ' + Math.round(yi(cabinet.shelf1)) + ' diep',
    },
    {
      id: 'frontPanelLower',
      name: 'Voorpaneel onderste lade',
      qty: 1,
      L: cabinet.W,
      W: cabinet.fLow.h,
      t: 18,
      mat: 'multiplex 18',
      note: 'Nerf horizontaal',
    },
    {
      id: 'frontPanelUpper',
      name: 'Voorpaneel bovenste lade',
      qty: 1,
      L: cabinet.W,
      W: cabinet.fUp.h,
      t: 18,
      mat: 'multiplex 18',
      note: 'Nerf horizontaal',
    },
    {
      id: 'backPanel',
      name: 'Achterwand (helft, schuin)',
      qty: 2,
      L: cabinet.W / 2,
      W: Math.ceil(backLen / 5) * 5,
      t: 9,
      mat: 'multiplex 9',
      note: 'Haaks gezaagd; onderkant na montage gelijk zagen met vloer',
    },
    {
      id: 'drawerSideLower',
      // Deliberately not paired: nesting in pairs does not save a sheet here (3 sheets of 18 mm, last sheet 28% instead of 19%)
      // and needs an extra diagonal saw cut.
      name: 'Ladezijde onder',
      qty: 2,
      L: cabinet.low.D,
      W: cabinet.low.Hf,
      t: 18,
      mat: 'multiplex 18',
      poly: dsPoly(cabinet.low),
      note: 'Vijfhoek, zie tekening',
    },
    {
      id: 'drawerFrontLower',
      name: 'Lade voorpaneel onder',
      qty: 1,
      L: cabinet.boxW - 2 * THICKNESS,
      W: cabinet.low.Hf,
      t: 18,
      mat: 'multiplex 18',
      note: '',
    },
    {
      id: 'drawerBackLower',
      name: 'Lade achterpaneel onder',
      qty: 1,
      L: cabinet.boxW - 2 * THICKNESS,
      W: cabinet.low.hb,
      t: 18,
      mat: 'multiplex 18',
      note: 'Laag achterpaneel',
    },
    {
      id: 'drawerSideUpper',
      pairEdge: [2, 3],
      name: 'Ladezijde boven',
      qty: 2,
      L: cabinet.up.D,
      W: cabinet.up.Hf,
      t: 18,
      mat: 'multiplex 18',
      poly: dsPoly(cabinet.up),
      note: 'Vijfhoek, zie tekening',
    },
    {
      id: 'drawerFrontUpper',
      name: 'Lade voorpaneel boven',
      qty: 1,
      L: cabinet.boxW - 2 * THICKNESS,
      W: cabinet.up.Hf,
      t: 18,
      mat: 'multiplex 18',
      note: '',
    },
    {
      id: 'drawerBackUpper',
      name: 'Lade achterpaneel boven',
      qty: 1,
      L: cabinet.boxW - 2 * THICKNESS,
      W: cabinet.up.hb,
      t: 18,
      mat: 'multiplex 18',
      note: 'Laag achterpaneel',
    },
    {
      id: 'drawerBottomLower',
      name: 'Ladebodem onder',
      qty: 1,
      L: cabinet.boxW,
      W: cabinet.low.D,
      t: 9,
      mat: 'multiplex 9',
      note: 'Onder de zijkanten geschroefd',
    },
    {
      id: 'drawerBottomUpper',
      name: 'Ladebodem boven',
      qty: 1,
      L: cabinet.boxW,
      W: cabinet.up.D,
      t: 9,
      mat: 'multiplex 9',
      note: 'Onder de zijkanten geschroefd',
    },
    {
      id: 'batten',
      name: 'Verstijvingslat ladebodem',
      qty: cabinet.low.batt.length + cabinet.up.batt.length,
      L: cabinet.boxW - 2 * THICKNESS,
      W: 40,
      t: 18,
      mat: 'multiplex 18',
      note: cabinet.low.batt.length + ' in onderste lade, ' + cabinet.up.batt.length + ' in bovenste; op de kant',
    },
  ];
  // Grain: by default it runs along the length of the sheet (the part may not be rotated).
  // Only parts that are out of sight or where it does not matter have free grain.
  const FREE_GRAIN_IDS = [
    'backPanel',
    'drawerFrontLower',
    'drawerBackLower',
    'drawerFrontUpper',
    'drawerBackUpper',
    'drawerBottomLower',
    'drawerBottomUpper',
    'batten',
  ];
  parts.forEach((p) => (p.grain = FREE_GRAIN_IDS.includes(p.id) ? 'free' : 'length'));
  parts.forEach((p, i) => (p.n = i + 1)); // sequence number on drawings and lists
  const part = (id) => {
    const p = parts.find((q) => q.id === id);
    if (!p) throw new Error('onbekend onderdeel: ' + id);
    return p;
  };
  const nr = (id) => part(id).n;

  // Does every part fit on the sheet? (bounding box; trapezoid pairs are checked separately in sheet-layout.js)
  parts.forEach((p) => {
    const [shortSide, longSide] = [SHEET_WIDTH, SHEET_LENGTH].sort((a, b) => a - b);
    const [pk, pl] = [p.L, p.W].sort((a, b) => a - b);
    if (pk > shortSide || pl > longSide)
      throw new Error(
        `dimensions.json: onderdeel ${p.n} (${p.name}, ${fmt(p.L)} × ${fmt(p.W)} mm) past niet op een plaat van ${SHEET_LENGTH} × ${SHEET_WIDTH} mm`,
      );
  });

  return {
    THICKNESS,
    THICKNESS_9,
    slope,
    ANG,
    BEVEL,
    DENSITY,
    ASSUMED_CONTENTS_KG,
    SLIDE_HEIGHT,
    maxSlideLength,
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
    DRAWER_HEIGHT_LOSS,
    cabinet,
    mkDrawer,
    fh,
    hx,
    BFL,
    BFP,
    boxFrontU,
    rowsAt,
    jointZ,
    crow,
    sidePoly,
    dsPoly,
    backLen,
    parts,
    part,
    nr,
  };
}

module.exports = { buildModel };
