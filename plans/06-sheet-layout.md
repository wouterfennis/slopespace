# Plan 06 - Sheet layout

## Goal
Better material use and clear grain rules. This deliberately affects the output (a different layout), so it is separate from the refactor.

## Preconditions
Plan 05.3 (named parts) and the snapshot test from plan 04; the snapshot is deliberately updated here.

## Decisions for the user (up front)
1. Should parts keep their grain direction by default (only rotate when explicitly allowed), or is rotating fine everywhere? Now: only fronts 5 and 6 and trapezoid pairs are fixed.
2. Is a slightly lower utilisation acceptable for a simpler cutting order (guillotine cuts)?

## Tasks

### 6.1 Investigate drawer sides (part 8)
- Now: 8 is nested as a bounding rectangle; 1 and 11 as a pair. The reason for the difference is written down nowhere.
- Measure the utilisation of the bounding shape per drawer side (`area(poly) / (L*W)`) and calculate whether nesting in pairs (2 pieces, rotated 180°) saves space in the current layout.
- If it wins (sheets or considerably more offcut): `paarNesting` for 8 too; otherwise a comment in the code that this is deliberate, with figures.

### 6.2 Grain marking per part
- Field `nerf: 'lengte' | 'vrij'` on `parts` (replaces `noRot`).
- Side walls and fronts: `lengte`; inner drawer parts: `vrij`.
- Adjusted legend/text on the sheet layout pages ("gedraaid" -> explicit grain direction).

### 6.3 Evaluate an alternative strategy
- Compare the current heuristic with: sorting by height/width (shelf), trying several sort orders and picking the best (cheap: 4-8 variants).
- Adopt only if the number of sheets drops or the utilisation measurably rises for the default dimensions and for some variations of `maten.json`.

### 6.4 Cutting order
- Optional: sort the sheet layout table so that it is logical for a saw (length cuts first), and add a `zaagsnedes` table. Only do this if 6.3 yields a guillotine structure.

### 6.5 Tests
- Unit tests for `pair()` (no overlap, chain >= `KERF`), `pack()` (all parts placed, no overlap, within sheet, `noRot` respected).
- Update the snapshot and mention the difference in sheets/utilisation in the commit.

## Acceptance
- Overlap/boundary test passes for default and variation dimensions.
- Number of sheets (now 3 × 18 mm, 2 × 9 mm) not higher; utilisation reported.
