# Notes: drawer unit under a knee wall

Written on 2026-11-07 during the design conversation.

## Assignment

A drawer unit for under a knee wall (bedroom, clothes). 2 drawers on top of each other, the lower one may be larger.
Plywood 18 mm (base 9 mm), screwed joints, overlay drawer fronts, ball-bearing slides, handle bars.
Goal: drawings to cut and assemble from.

## Space

- Installation space: width 1600, height 700, depth 800 mm.
- The back is sloped (roof slope): from the front 70 mm straight backwards, then sloping down to the floor at 800 mm.
  Slope = atan(700 / 730) = 43.8 degrees. Depth at height z (from the floor): 70 + (700 - z) * 1.0429 (measured from the front of the ceiling).

## Decisions

- First design (straight back) replaced when it turned out the back is sloped.
- One wide cabinet over the full width (1596 mm), no middle divider. Drawer box 1534 mm wide.
- Lower drawer: slide 650 mm, compartment 288 mm; upper drawer: slide 350 mm, compartment 356 mm (wedge drawer, back 45 mm high).
- Side walls trapezoids (765 bottom, 37 top); base/top with a 46 degree bevelled back edge.
- Back panel: one sloped piece 1596 x 1010 mm (2026-12-11; was two halves of 798 mm). The halves met in the middle
  with nothing behind the seam (there is no middle divider), so the seam could bow. One piece costs a third 9 mm sheet
  for the default dimensions (the halves fitted on two) and limits the cabinet width to the sheet length.
- Drawer back panel (2026-12-11): never higher than the drawer box. When the roof leaves more room at the back than the box
  is high (a low compartment), the back panel is as high as the drawer front and the drawer side is a plain rectangle
  (not cut as a pair). Before this, such a drawer got a back panel taller than the box and a self-intersecting side.
  Assumption, not tested physically: a rectangular drawer box is the obvious construction here.

- No divider (2026-12-11, at the user's request): the drawers are separated only by the gap between them; the
  slides hang from the side walls. The upper compartment gets the 18 mm of the divider. Risk, not tested physically:
  without a top (flatDepth 0) the side walls are held at the top only by the back panel, so they may not stay parallel
  at the front top, where the upper slides hang. The assembly steps ask for a temporary batten across the front top until
  the back panel is on. A narrow fixed rail at the front top would be the fallback if the slides bind.

- TypeScript without a build step (2026-12-18, plan 09): Node runs the `.ts` files itself (type stripping), and
  `tsc` only checks types (`noEmit`, part of `npm run check`). So there is no `dist/` to keep in step, and
  `node generate.ts`, the site, the tests and the Docker image run the source as it is. The price: only syntax
  that can be erased is allowed (`erasableSyntaxOnly`): no `enum`, `namespace` or constructor parameter
  properties; use `as const` objects and union types instead. Type-only imports use `import type`, and imports
  name the `.ts` file. `eslint.config.js` stays JavaScript.

## Open points / risks

- Slides of 650 mm are not available everywhere (often max 600). The upper slide can be 350 mm at most.
- Wide drawers (1534 mm) are heavy: an empty lower drawer is about 23 kg (birch). The book now asks for slides of >= 45 kg
  per pair: 45 mm high slides with 60 kg are hardly sold in the Netherlands (Topslide 757, Hettich KA 5632 and SO-TECH
  KV1-45 are all 45 kg per pair, checked 2026-12); heavy-duty slides (75 kg) are 53 mm high, which `SLIDE_HEIGHT` does
  not support. With 45 kg the default lower drawer leaves about 22 kg for the contents; lighter plywood leaves more
  (see the page "Weight and load capacity"). Not tested physically.
  Alternative: a middle divider (2 compartments, 4 drawers) = lighter and stiffer. Not built into the generator.
- Profile, wall and skirting must be measured on site before cutting.
- The top is only 56 mm deep; the cabinet gets its stiffness from the back panel and the fixing to the wall.
- Drawings have not been physically tested. Build one drawer box as a trial first.

## Possible extensions

- Middle divider and four drawers.
- Handle shapes or handle-less.
- Export DXF for CNC/cutting service.

## Code status (2026-11-07)

The generator was cleaned up following the plans in `plans/` (bugs and validation, derived texts, repo hygiene, tests, refactor, sheet layout). See `README.md` for the current setup. The open points above (availability of slides, measuring, trial build, middle divider) are not resolved yet.
