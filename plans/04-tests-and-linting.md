# Plan 04 - Tests and linting

## Goal
A safety net before the refactor (plan 05) and catching regressions such as the NaN from plan 01.

## Dependency
Plan 03.5 (`package.json`). Use the built-in `node:test`; no extra test framework.

## Tasks

### 4.1 Smoke test on the default dimensions
- `test/rook.test.js`: run the generator in a temporary directory (`fs.mkdtempSync`) via `child_process`.
- Check: exit code 0, 17 SVGs + 3 CSVs + HTML present, no `NaN` or `undefined` in any SVG/CSV/HTML.
- Check that all `<svg>` are well formed (simple: starts with `<svg`, ends with `</svg>`, number of `<text`/`</text>` equal).

### 4.2 Sensitivity test
- Table of deviating configs (`lengteBoven` 305-350 step 5, `hoogteOnderVak` 250-330, `plafond.vlakDiepte` 40-200): every combination must either succeed without NaN, or give a clean `Fout:` message (no stack trace).
- This would have caught the `crow()` bug (plan 01).

### 4.3 Snapshot of the cut list
- `test/snapshot/zaaglijst.csv` and `stuklijst.csv` for the default dimensions; the test compares (without the date). For a deliberate change: `npm run test:update`.
- This is the safety net for plans 05 and 06 (output must stay identical).

### 4.4 Unit tests for pure functions (after plan 05)
- `crow`, `rowsAt`, `fmt`, `area`, `pair`, `pack`: small, fast tests.

### 4.5 ESLint
- `eslint` with `eslint:recommended` + `no-unused-vars`, `no-undef` (Node environment).
- First only warnings; clean up unused imports in all sheet modules.
- Script `npm run lint`; optionally pre-commit via `npm run check` (format + lint + test).

### 4.6 Broaden `esc()` (`src/svg.js:5`)
- Also escape `>` and `"`; test with a string containing `<>&"`.
- Check that `html` in `uitvoer.js` uses the same `esc` for table cells and list items.

## Acceptance
- `npm test` passes on a clean checkout; demonstrably fails if `crow()` is put back to the old version.
- `npm run lint` without warnings.
