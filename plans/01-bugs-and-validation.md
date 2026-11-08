# Plan 01 - Bugs and validation

## Goal
No silent `NaN` in drawings; clear error messages for unusable dimensions.

## Tasks

### 1.1 Fix `crow()` (`src/model.js:85-89`)
- Problem: for 70 < H < 95, `n = 1` and `(i*(H-50))/(n-1)` becomes 0/0 = NaN.
  Reproduced with `geleiders.lengteBoven` 305-315 (hb 75-85).
- Fix: `const n = Math.max(2, Math.round((H - 50) / 90) + 1);`
- Check: for H = 71..94 two points, within [25, H-25]. For H = 95 and higher identical to the current behaviour (default output stays the same).

### 1.2 Check other division-by-zero / negative values
- `rowsAt(zm)`: with `yi(zm) < 2*m` negative positions appear; check and catch.
- `BFP = min(185, (BFL-200)/7)`: negative for a small `boxW`; add validation.

### 1.3 Error messages with context (`src/model.js`)
- `'u1<0'` -> message with drawer name, value and which dimension in `maten.json` to reduce.
- `'fronts'` and `'voeg niet op schot'` -> same, with the found and expected values.
- All messages in Dutch and in the same style as `config.js` (`maten.json: "..." ...`).

### 1.4 Extra validation in `config.js`
- `tot`/`Hf` of both drawers must be positive (now only indirectly via `hb < 45`).
- `compUp` and `compLow` minimally usable (e.g. >= slide height 45 + `LADE_HOOGTEVERLIES`).
- Parts must fit on the sheet: check the largest part (`kast.W` vs `plaat.lengte`, etc.) up front, with a clean message instead of "past niet: ...".
- Show all validation errors as `Fout: ...` without a stack trace in `genereer.js` (try/catch around the requires, `process.exit(1)`).

## Acceptance
- `lengteBoven` = 305, 310, 315 gives valid SVGs without `NaN` (`grep -l NaN uitvoer/*.svg` empty).
- Deliberately wrong dimensions give a readable message without a stack trace.
- Default `maten.json` gives unchanged output.
