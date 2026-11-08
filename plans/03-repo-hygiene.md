# Plan 03 - Repo hygiene

## Goal
A calm git history, readable source code, and clear console output.

## Tasks

### 3.1 Date in the sheet frame (`src/pagina.js:21`)
- Problem: `new Date()` changes all SVGs every day.
- Choice (ask the user): (a) keep the date and stop tracking `uitvoer/`, or (b) replace the date by an optional field `project.datum` in `maten.json`.
- Recommended: (a) + option (b) as override.

### 3.2 `uitvoer/` out of git
- `.gitignore`: add `uitvoer/`.
- `git rm -r --cached uitvoer` (22 files). First decide whether an example output should stay in the repo (then `voorbeeld/` with a fixed date).
- Update the README: output is generated, not shipped.

### 3.3 BOM characters in source code
- `src/config.js:6` (regex) and `src/uitvoer.js` (`csv()`): replace the invisible character by `﻿`.
- Check: `grep -nP "\xEF\xBB\xBF" -r src` returns nothing.

### 3.4 Debug output (`src/uitvoer.js`, at the bottom)
- Replace the `console.log` dump by a short summary: number of sheets, plates, output directory, path to `tekeningenboek.html`.
- Optional `--verbose` for the old dump.

### 3.5 `package.json`
- Add: `name`, `private: true`, `engines.node >= 18`, scripts `genereer`, `format`, `lint`, `test`; devDependencies `prettier` (and later `eslint`, see plan 04).
- `.gitignore` already contains `node_modules/`; commit `package-lock.json`.
- README: usage via `npm run genereer` next to `genereer.cmd`.

### 3.6 `genereer.cmd`
- The error message only mentions `maten.json` and Node; possibly do not suppress Node's own error message (it is already shown). No change needed unless 1.4 uses `process.exit(1)` - then test that the `errorlevel` branch works.

## Acceptance
- Two runs on different days give no git diff in tracked files.
- `git status` clean after `genereer.cmd`.
- Console shows at most a few lines.
