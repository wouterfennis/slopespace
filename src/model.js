'use strict';
const { minFlatDepth } = require('./limits');
const {
  THICKNESS,
  THICKNESS_9,
  FRONT_THICKNESS,
  GROOVE_DEPTH,
  GROOVE_OFFSET,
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

// All derived dimensions and parts for the given input (see config.js: makeCfg).
function buildModel(cfg, t) {
  const { fmt } = t;
  const {
    config,
    IN,
    FLAT_DEPTH,
    SLIDE_LENGTH_LOWER,
    SLIDE_LENGTH_UPPER,
    SLIDE_CLEARANCE,
    SHEET_LENGTH,
    SHEET_WIDTH,
    BATTENS,
  } = cfg;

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
    OYF = IN.D - FRONT_THICKNESS,
    OYT = FLAT_DEPTH - FRONT_THICKNESS,
    OX1 = IN.B - SIDE_CLEARANCE,
    OZ1 = IN.H - HEIGHT_CLEARANCE / 2; // edge of the installation space (y from the cabinet front; front panel y=-FRONT_THICKNESS)
  const PHk = Math.round(9 * Math.hypot(1, slope)); // horizontal thickness of the 9 mm sloped back panel
  const roofY = (z) => OYT + (OZ1 - z) * slope; // ceiling line
  const yo = (z) => roofY(z) - BACK_PANEL_CLEARANCE; // outer face of the back panel
  const yi = (z) => yo(z) - PHk; // inner face of the back panel
  const zlim = (u) => OZ1 - (u + DRAWER_SIDE_CLEARANCE - yi(OZ1)) / slope; // highest point for the drawer side at depth u

  // flatDepth 0 = no flat ceiling: the roof slopes all the way to the front, so the cabinet has no top panel and is
  // only as high as the sloped back panel still reaches the front edge (the side walls end in a point).
  const hasTop = FLAT_DEPTH > 0;
  const maxHeight = IN.H - HEIGHT_CLEARANCE;
  const apexHeight = Math.floor(OZ1 - (BACK_PANEL_CLEARANCE + PHk - OYT) / slope);
  const cabinet = {
    W: IN.B - 2 * SIDE_CLEARANCE,
    H: hasTop ? maxHeight : Math.min(maxHeight, apexHeight),
    clr: SLIDE_CLEARANCE,
  };
  if (hasTop && yi(cabinet.H) < 0)
    throw new Error(
      t('model.error.flatTooShallow', {
        flatDepth: FLAT_DEPTH,
        overshoot: (-yi(cabinet.H)).toFixed(1),
        minimum: minFlatDepth({ width: IN.B, height: IN.H, depth: IN.D }),
      }),
    );
  cabinet.inW = cabinet.W - 2 * THICKNESS;
  cabinet.boxW = cabinet.inW - 2 * cabinet.clr;
  cabinet.compLow = config.layout.lowerCompartmentHeight;
  cabinet.compUp = cabinet.H - (hasTop ? 3 : 2) * THICKNESS - cabinet.compLow;
  cabinet.shelf0 = THICKNESS + cabinet.compLow;
  cabinet.shelf1 = cabinet.shelf0 + THICKNESS;
  // Longest slide (mm) for which the back of the drawer is still at least SLIDE_HEIGHT high.
  const maxSlideLength = (zs) => Math.floor((OZ1 - zs - SLIDE_HEIGHT) * slope - DRAWER_SIDE_CLEARANCE + yi(OZ1));
  function mkDrawer(D, z, comp, name) {
    const configField = name === 'lower' ? 'slides.lengthLower' : 'slides.lengthUpper';
    const d = { D, z, comp, name };
    const drawerName = name === 'lower' ? t('model.drawerLower') : t('model.drawerUpper');
    d.to = comp - DRAWER_HEIGHT_LOSS;
    d.Hf = d.to; // sides and front panel run down to the underside of the box; the bottom sits in a groove
    d.zs = z; // lower edge of the slide = lower edge of the drawer side
    d.zt = d.zs + SLIDE_HEIGHT;
    if (d.Hf < SLIDE_HEIGHT)
      throw new Error(
        t('model.error.compartmentLow', { drawer: drawerName, comp, frontHeight: d.Hf, minHeight: SLIDE_HEIGHT }),
      );
    const hbRaw = zlim(D) - d.zs;
    d.hb = Math.floor(hbRaw / 5) * 5;
    if (d.hb < SLIDE_HEIGHT)
      throw new Error(
        t('model.error.slideTooLong', {
          configField,
          length: D,
          drawer: drawerName,
          maxLength: maxSlideLength(d.zs),
          backHeight: hbRaw.toFixed(1),
        }),
      );
    d.u1 = D - (d.Hf - d.hb) * slope;
    if (d.u1 < 0)
      throw new Error(
        t('model.error.invalidShape', { drawer: drawerName, overshoot: (-d.u1).toFixed(1), configField }),
      );
    // Distance of the stiffening battens from the front (none unless drawers.battens is true).
    if (!BATTENS) d.batt = [];
    else if (d.D > 500) d.batt = [1, 2].map((i) => Math.round((THICKNESS + ((D - 2 * THICKNESS) * i) / 3) / 5) * 5);
    else d.batt = [Math.round((THICKNESS + (D - 2 * THICKNESS) / 2) / 5) * 5];
    return d;
  }
  cabinet.low = mkDrawer(SLIDE_LENGTH_LOWER, THICKNESS + DRAWER_CLEARANCE_BOTTOM, cabinet.compLow, 'lower');
  cabinet.up = mkDrawer(SLIDE_LENGTH_UPPER, cabinet.shelf1 + DRAWER_CLEARANCE_BOTTOM, cabinet.compUp, 'upper');
  const fh = Math.round((cabinet.shelf0 + cabinet.shelf1) / 2 - GAP / 2 + 0.5);
  cabinet.fLow = { z0: 0, h: fh };
  cabinet.fUp = { z0: fh + GAP, h: cabinet.H - fh - GAP };
  if (cabinet.fLow.h + GAP + cabinet.fUp.h !== cabinet.H)
    throw new Error(
      `Internal check: front panels (${cabinet.fLow.h} + ${GAP} + ${cabinet.fUp.h}) do not fill the cabinet height ${cabinet.H}; check layout.lowerCompartmentHeight`,
    );
  if (Math.abs(cabinet.fLow.h + GAP / 2 - (cabinet.shelf0 + cabinet.shelf1) / 2) > 1)
    throw new Error(
      `Internal check: the gap between the front panels (at ${cabinet.fLow.h + GAP / 2} mm) is not at the middle of the divider (${(cabinet.shelf0 + cabinet.shelf1) / 2} mm)`,
    );
  const hx = [cabinet.W / 4, (cabinet.W * 3) / 4];
  const BFL = cabinet.boxW - 2 * THICKNESS,
    BFP = Math.min(185, (BFL - 200) / 7);
  if (BFL <= 200 || BFP <= 0) throw new Error(t('model.error.narrow', { innerWidth: BFL }));
  const boxFrontU = Array.from({ length: 8 }, (_, i) => (BFL - 7 * BFP) / 2 + BFP * i);
  const rowsAt = (zm) => {
    const d = yi(zm);
    const n = d > 600 ? 5 : d > 300 ? 3 : 2;
    const m = d > 300 ? 50 : 12;
    return Array.from({ length: n }, (_, i) => m + (i * (d - 2 * m)) / (n - 1));
  };
  const jointZ = [9, (cabinet.shelf0 + cabinet.shelf1) / 2, ...(hasTop ? [cabinet.H - 9] : [])];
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
  // Remark with the groove dimensions for the drawer sides and fronts.
  const groove = (key) => t(key, { width: THICKNESS_9, depth: GROOVE_DEPTH, offset: GROOVE_OFFSET });
  // The bottom runs GROOVE_DEPTH into the groove of the sides, the front panel and the back panel.
  const bottomL = cabinet.boxW - 2 * THICKNESS + 2 * GROOVE_DEPTH;
  const bottomEnds = 2 * (THICKNESS - GROOVE_DEPTH); // front and back: panel thickness minus the groove
  const parts = [
    {
      id: 'sideWall',
      pairEdge: [1, 2], // two pieces from one rectangle: saw line = edge from point 1 to point 2
      name: t('part.sideWall.name'),
      qty: 2,
      L: Math.round(yi(0)),
      W: cabinet.H,
      t: 18,
      mat: t('material.plywood18'),
      poly: sidePoly,
      note: t('part.sideWall.note', {
        sideDepthLower: Math.round(yi(0)),
        sideDepthUpper: Math.round(yi(cabinet.H)),
        cabinetHeight: cabinet.H,
      }),
    },
    ...(hasTop
      ? [
          {
            id: 'top',
            name: t('part.top.name'),
            qty: 1,
            L: cabinet.inW,
            W: Math.round(yi(cabinet.H - THICKNESS)),
            t: 18,
            mat: t('material.plywood18'),
            note: t('part.bevelNote', { bevel: fmt(BEVEL), depth: Math.round(yi(cabinet.H)) }),
          },
        ]
      : []),
    {
      id: 'base',
      name: t('part.base.name'),
      qty: 1,
      L: cabinet.inW,
      W: Math.round(yi(0)),
      t: 18,
      mat: t('material.plywood18'),
      note: t('part.bevelNote', { bevel: fmt(BEVEL), depth: Math.round(yi(18)) }),
    },
    {
      id: 'divider',
      name: t('part.divider.name'),
      qty: 1,
      L: cabinet.inW,
      W: Math.round(yi(cabinet.shelf0)),
      t: 18,
      mat: t('material.plywood18'),
      note: t('part.bevelNote', { bevel: fmt(BEVEL), depth: Math.round(yi(cabinet.shelf1)) }),
    },
    {
      id: 'frontPanelLower',
      name: t('part.frontPanelLower.name'),
      qty: 1,
      L: cabinet.W,
      W: cabinet.fLow.h,
      t: FRONT_THICKNESS,
      mat: t('material.plywood9'),
      note: t('part.frontPanel.note'),
    },
    {
      id: 'frontPanelUpper',
      name: t('part.frontPanelUpper.name'),
      qty: 1,
      L: cabinet.W,
      W: cabinet.fUp.h,
      t: FRONT_THICKNESS,
      mat: t('material.plywood9'),
      note: t('part.frontPanel.note'),
    },
    {
      id: 'backPanel',
      name: t('part.backPanel.name'),
      qty: 2,
      L: cabinet.W / 2,
      W: Math.ceil(backLen / 5) * 5,
      t: 9,
      mat: t('material.plywood9'),
      note: t('part.backPanel.note'),
    },
    {
      id: 'drawerSideLower',
      // Deliberately not paired: nesting in pairs does not save a sheet here (3 sheets of 18 mm, last sheet 28% instead of 19%)
      // and needs an extra diagonal saw cut.
      name: t('part.drawerSideLower.name'),
      qty: 2,
      L: cabinet.low.D,
      W: cabinet.low.Hf,
      t: 18,
      mat: t('material.plywood18'),
      poly: dsPoly(cabinet.low),
      note: groove('part.drawerSide.note'),
    },
    {
      id: 'drawerFrontLower',
      name: t('part.drawerFrontLower.name'),
      qty: 1,
      L: cabinet.boxW - 2 * THICKNESS,
      W: cabinet.low.Hf,
      t: 18,
      mat: t('material.plywood18'),
      note: groove('part.drawerFront.note'),
    },
    {
      id: 'drawerBackLower',
      name: t('part.drawerBackLower.name'),
      qty: 1,
      L: cabinet.boxW - 2 * THICKNESS,
      W: cabinet.low.hb,
      t: 18,
      mat: t('material.plywood18'),
      note: groove('part.drawerBack.note'),
    },
    {
      id: 'drawerSideUpper',
      pairEdge: [2, 3],
      name: t('part.drawerSideUpper.name'),
      qty: 2,
      L: cabinet.up.D,
      W: cabinet.up.Hf,
      t: 18,
      mat: t('material.plywood18'),
      poly: dsPoly(cabinet.up),
      note: groove('part.drawerSide.note'),
    },
    {
      id: 'drawerFrontUpper',
      name: t('part.drawerFrontUpper.name'),
      qty: 1,
      L: cabinet.boxW - 2 * THICKNESS,
      W: cabinet.up.Hf,
      t: 18,
      mat: t('material.plywood18'),
      note: groove('part.drawerFront.note'),
    },
    {
      id: 'drawerBackUpper',
      name: t('part.drawerBackUpper.name'),
      qty: 1,
      L: cabinet.boxW - 2 * THICKNESS,
      W: cabinet.up.hb,
      t: 18,
      mat: t('material.plywood18'),
      note: groove('part.drawerBack.note'),
    },
    {
      id: 'drawerBottomLower',
      name: t('part.drawerBottomLower.name'),
      qty: 1,
      L: bottomL,
      W: cabinet.low.D - bottomEnds,
      t: 9,
      mat: t('material.plywood9'),
      note: t('part.drawerBottom.note'),
    },
    {
      id: 'drawerBottomUpper',
      name: t('part.drawerBottomUpper.name'),
      qty: 1,
      L: bottomL,
      W: cabinet.up.D - bottomEnds,
      t: 9,
      mat: t('material.plywood9'),
      note: t('part.drawerBottom.note'),
    },
    ...(BATTENS
      ? [
          {
            id: 'batten',
            name: t('part.batten.name'),
            qty: cabinet.low.batt.length + cabinet.up.batt.length,
            L: cabinet.boxW - 2 * THICKNESS,
            W: 40,
            t: 18,
            mat: t('material.plywood18'),
            note: t('part.batten.note', { lowerCount: cabinet.low.batt.length, upperCount: cabinet.up.batt.length }),
          },
        ]
      : []),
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
    if (!p) throw new Error('Unknown part: ' + id);
    return p;
  };
  const nr = (id) => part(id).n;

  // Does every part fit on the sheet? (bounding box; trapezoid pairs are checked separately in sheet-layout.js)
  parts.forEach((p) => {
    const [shortSide, longSide] = [SHEET_WIDTH, SHEET_LENGTH].sort((a, b) => a - b);
    const [pk, pl] = [p.L, p.W].sort((a, b) => a - b);
    if (pk > shortSide || pl > longSide)
      throw new Error(
        t('model.error.partTooBig', {
          number: p.n,
          name: p.name,
          length: fmt(p.L),
          width: fmt(p.W),
          sheetLength: SHEET_LENGTH,
          sheetWidth: SHEET_WIDTH,
        }),
      );
  });

  return {
    hasTop,
    hasBattens: BATTENS,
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
