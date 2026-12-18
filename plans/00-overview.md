# Plans after the code review

Source: code review of the whole repo (2026-11-07). Every point from the review is in exactly one plan.

Plans 01-06 are historical: they describe the code as it was then, so they use the pre-English (Dutch) identifier and file names (`maten.json`, `genereer.js`, `kast`, `src/bladen/`, ...). See plan 07 for the rename.

| Plan | Subject | Priority | Depends on |
|---|---|---|---|
| [01-bugs-and-validation](01-bugs-and-validation.md) | `crow()` NaN, error messages, extra validation | High | - |
| [02-derive-fixed-texts](02-derive-fixed-texts.md) | 46°, 13 mm, 600/350, kg texts derived from the calculation | High | - |
| [03-repo-hygiene](03-repo-hygiene.md) | `uitvoer/` in git, date in frame, BOM, package.json, debug output | Medium | - |
| [04-tests-and-linting](04-tests-and-linting.md) | Regression test, eslint, `esc()` | Medium | 03 (package.json) |
| [05-refactor-structure](05-refactor-structure.md) | `main()`, split uitvoer.js, named parts, constants, naming | Low | 04 (safety net) |
| [06-sheet-layout](06-sheet-layout.md) | Nesting part 8, grain check | Low | 05 (named parts) |
| [07-english-and-bilingual](07-english-and-bilingual.md) | Repo in English, Dutch/English switch for site, drawings and book (CSV stays English) | Medium | 06 |
| [08-pdf](08-pdf.md) | Real PDF output (CLI and site) | Low | 07 |
| [09-typescript](09-typescript.md) | TypeScript without a build step (Node type stripping), type check in CI, clearer model structure | Low | - |

## Order
1. 01 and 02 in parallel (they touch different lines; 02 does touch the `model.js` notes, 01 `crow`/`mkDrawer`).
2. 03, then 04 so there is a safety net.
3. 05 only after 04: a refactor without tests is risky.
4. 06 last; it needs a design choice from the user.

## Way of working per plan
- One commit (or PR) per plan, with Prettier applied: `npx prettier --write genereer.js src`.
- Check after every change: `node genereer.js maten.json <temporary directory>` and compare with the current `uitvoer/` (must be identical, except where the plan intends a change).

## Status (2026-11-07)
Plans 01 to 06 have been carried out.
- 1.2: `rowsAt` with negative hole positions is not caught separately (only the drawer width).
- 5.5: `kast.W/H/inW/boxW/clr` were not renamed.
- 6: decisions by the user: keep grain by default (only free grain may rotate) and a slightly lower utilisation is acceptable. The lower drawer side (8) is deliberately not paired (no sheet less, last sheet 28% instead of 19%). The sheet layout tries four orders; `zaagsneden.csv` was added. Default dimensions stay at 3 + 2 sheets.
