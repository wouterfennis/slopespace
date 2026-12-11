# Plan 07 - English codebase and Dutch/English output

## Goal
1. The whole repo is in English: code, identifiers, file names, comments, tests, docs, plans.
2. Everything a user sees can be switched between Dutch and English with a dropdown:
   - the website (UI, error messages),
   - the generated drawings (SVG sheets: titles, dimension labels, legends, title block),
   - the drawing book (HTML; a real PDF is a separate plan, see [08-pdf](08-pdf.md)),
   - the assembly text and part names in the book. The CSV files are always English (decision 3),
3. The default language is English. Dutch stays fully supported and is not a second-class translation.

## Starting point
- About 2,700 lines of JS. Dutch is everywhere: identifiers (`maakModel`, `kast`, `zaaglijst`), file names (`genereer.js`, `maten.json`), user text in `model.js` (part names, notes), `bladen/*.js` (drawing labels), `uitvoer/*.js` (CSV headers, HTML, assembly steps), `site/server.js`, tests, README, CONTRIBUTING, `notities.md`, `plans/`.
- There is no PDF today. The drawing book is an A3-landscape HTML file meant for "print to PDF"; real PDF output is plan 08.
- Strings are built with template literals and numbers inline (`fmt()` gives a decimal comma). Word order differs between languages, so a plain find-and-replace of strings is not enough.

## Status
- **7.1 done** (commit 295832f, tag `before-english`): everything in English; output unchanged.
- **7.2 and 7.3 done** (commit 7fa1e17): all user-visible text is in `src/i18n/nl.js` and `en.js`; Dutch output was byte-identical to before; English works.
- **7.4 done**: `--lang`, default language English, CSV files always English (comma separated, decimal point, fixed English names `cut-list.csv`, `sheet-layout.csv`, `saw-cuts.csv`, `parts-list.csv`; produced from a second English run when another language is selected), book and SVG names follow the language.
- **7.5 done**: website with a language dropdown (cookie, `?lang=`, browser language), result pages and files per language without re-entering dimensions, errors in the chosen language, nonce-based CSP.
- **7.6 done**: tests for catalogue parity, used/unused keys, English and Dutch runs, the website, snapshots (CSV is English only, so one set) and a label-width check. The check found text running off the page (also in the old Dutch text); the exploded-cabinet note is now split over three lines.
- **7.7 done**: README, CONTRIBUTING, CLAUDE.md and `example/en` + `example/nl`.
- Plan 07 is complete. PDF output is plan 08.

## Decisions for the user (before starting)
1. **File and config names. Decided: rename everything to English** (`genereer.js` -> `generate.js`, `maten.json` -> `dimensions.json`, English config keys such as `inbouwruimte` -> `installation`). `loadConfig` accepted the old Dutch keys with a one-time warning for a while; that shim was removed on 2026-12-11 (no existing users to keep working).
2. **README. Decided: English only**, no Dutch README. The Dutch language lives in the app (site and output), not in the docs.
3. **CSV. Decided: always English** (English headers, part names and notes; `,` separator, decimal point), whatever language is selected. The CSV is a data exchange format, not a reading document.
4. **Output file names.** The CSV file names are fixed English (`cut-list.csv`, `sheet-layout.csv`, `cut-sequence.csv`, `parts-list.csv`). SVG and book names follow the selected language (`13-plaatindeling-...svg` / `13-sheet-layout-...svg`), derived from the translated titles as now.

## Design

### Translation catalogue
- `src/i18n/index.js` exports `createTranslator(locale)` returning `t(key, params)` and `fmt` (number formatting for that locale). `src/i18n/en.js` and `src/i18n/nl.js` are plain objects `{ key: 'text with {param}' }`.
- Keys are English, dotted and grouped: `part.sideWall.name`, `part.sideWall.note`, `sheet.overview.title`, `assembly.step.cabinet`, `csv.cutList.header.length`.
- Parameters are named, never positional, so translators can reorder: `'Place the base ({base}) flat...'`. Numbers are formatted by the caller through the locale's `fmt` before they go in.
- Plurals and units: only a few cases (sheets, screws); use two keys (`one`/`other`) where needed instead of a plural library.
- **No global state.** The translator is created once in `generate()` from `options.locale` and travels in `ctx` / `cfg` like the model does today (plan 05 rule: no side effects on require).
- Unknown locale -> clear error listing the supported ones. Missing key in `nl` -> falls back to `en` and is caught by the test in 7.6, never silently in production output.

### Where each kind of text moves
| Today | After |
|---|---|
| `model.js` part `name` / `note` | part has `id` only; name/note via `t('part.<id>.name')` at output time (the model stays language-free, so geometry and nesting are identical for both languages) |
| `bladen/*.js` labels, titles, legends | `ctx.t(...)`; sheet titles registered with `addPage(t('sheet.x.title'), ...)` |
| `pagina.js` title block | `t('frame.titleBlock')`, `t('frame.scale')`, `t('frame.sheet')` |
| `uitvoer/montage.js` steps and notes | catalogue entries with parameters |
| `uitvoer/stuklijst.js`, `html.js`, `montage.js` | text via `t`. `csv.js` uses the English catalogue only |
| `config.js` validation errors | `t('error.x', {...})` so the site shows them in the chosen language |

### Text width in drawings
English strings are usually shorter than Dutch, but not everywhere. Labels sit at fixed positions in the SVGs, so 7.6 adds a check that estimates text width per label (character count * font size factor) and fails when a label exceeds its available box. Visual check of all 17 sheets in both languages before finishing.

### Entry points
- CLI: `node generate.js [dimensions.json] [outdir] [--lang en|nl] [--verbose]`. `--lang` default `en`.
- API: `generate({ configFile, outDir, locale, verbose })`.
- Site: a `<select>` in the page header (English / Nederlands). Choice order: `?lang=` -> cookie -> `Accept-Language` -> `en`. The selection is also posted with the form, and the result page has the same dropdown: switching language re-renders the page and serves the drawings in the other language for the **same dimensions** (the result keeps its config; each language is generated on first request into `out/<lang>/`).

## Tasks

### 7.1 Rename identifiers, files, comments and docs to English (first)
- Tag first: `git tag before-english`. User-visible text stays Dutch in this step.
- Mechanical, one commit per area, `npm run check` green after each:
  - files: `genereer.js/.cmd` -> `generate.js/.cmd`, `maten.json` -> `dimensions.json`, `src/constanten.js` -> `constants.js`, `plaatindeling.js` -> `sheet-layout.js`, `bladen/` -> `pages/` ("sheet" is already the plywood sheet), `uitvoer/` -> `output/`, `pagina.js` -> `page.js`, `notities.md` -> `notes.md`, `voorbeeld/` -> `example/`, git-ignored output dir `uitvoer` -> `out`.
  - identifiers: `maakModel` -> `buildModel`, `kast` -> `cabinet`, `zaaglijstRijen` -> `cutListRows`, etc. (full mapping table in the PR description).
  - all code comments, test names, npm scripts (`genereer` -> `generate`, `voorbeeld` -> `example`).
  - config keys in English, old Dutch keys accepted with a one-time deprecation warning (decision 1).
  - `.gitignore`, `.dockerignore`, `Dockerfile`, `eslint.config.js`, CI, `package.json`, the `/gezond` health route -> `/health`.
  - README, CONTRIBUTING, plans 01-06 and the overview, `notes.md` rewritten in English.
- **Acceptance gate:** snapshots pass and the regenerated example is identical to before, apart from renamed files.

### 7.2 Extract strings, keep Dutch output identical
- Introduce `src/i18n/` with the translator and a `nl.js` filled from the current text. All new code, keys and comments are English.
- Replace every user-visible literal with `t(...)`. Do this file by file, committing in small steps.
- **Acceptance gate:** snapshots pass unchanged and the example generated with `--lang nl` is byte-identical to the current files.

### 7.3 English catalogue
- Write `en.js` with the same keys. Unit terms: keep "mm"; "multiplex" -> "plywood"; "kogelgeleider" -> "ball-bearing drawer slide"; "knieschot" -> "knee wall" (the sloped-ceiling space); "ladeblok" -> "drawer unit"; "zaaglijst" -> "cut list"; "stuklijst" -> "parts list" (bill of materials); "voorpaneel" -> "drawer front"; "achterwand" -> "back panel". Collect these in a short glossary at the top of `en.js` so terms stay consistent.
- Check angle/decimal formats (`46,3°` vs `46.3°`) and the A3 sheet frame text.

### 7.4 Language option in the generator
- `--lang`, `locale` option, validation of the value, localised file names (decision 4); CSV output ignores `--lang` (decision 3), `<html lang>` follows the locale.
- Dimension/validation errors are translated.

### 7.5 Website
- Rewrite `site/server.js` strings through the same translator (UI catalogue sections `site.*`).
- Language dropdown in the header on every page; cookie `lang`, `?lang=` override, `Accept-Language` default.
- Result page: dropdown that switches the language of the drawing book and all downloads without re-entering dimensions.
- Keep `/health` (rename from `/gezond`) and update the Dockerfile `HEALTHCHECK`.
- Tests: request tests for `/`, `/generate`, switching language on a result, bad dimensions in both languages.

### 7.6 Tests
- **Catalogue completeness:** `en` and `nl` have exactly the same keys and the same `{param}` names per key; no empty strings.
- **Used keys exist:** scan the source for `t('...')` calls and assert every key is in the catalogue (and no catalogue key is unused).
- **Snapshots per language:** the CSV snapshots are English only; add text snapshots of the assembly steps for `en` and `nl`.
- **Smoke test:** generate in both languages, assert all expected files exist, SVGs are well-formed, no `undefined` / `{param}` left in any output.
- **Label width check** (see Design).
- Update `scripts/snapshots-bijwerken.js` -> `scripts/update-snapshots.js` for both languages.

### 7.7 Documentation and examples
- `README.md`, `CONTRIBUTING.md`, `LICENSE` header text, plans (translate plans 01-06 and the overview into English, file names too: `01-bugs-and-validation.md`, ...), `notes.md`.
- Regenerate `example/` for both languages (`example/en/`, `example/nl/`) and update the README images.
- Do not rewrite git history; old commit messages stay Dutch.

## Order and commits
7.1 (rename to English, output unchanged) -> 7.2 (extract strings, Dutch identical) -> 7.3 (English catalogue) -> 7.4 -> 7.6 (grows with each step, finalise here) -> 7.5 -> 7.7. One commit per sub-step, `npm run check` green on every commit. 7.1 is the biggest diff but purely mechanical and guarded by the existing snapshots; doing it first means all i18n code is written in English from the start.

## Acceptance
- No Dutch left in code, identifiers, comments, tests or docs, other than the Dutch catalogue (`nl.js`) and the Dutch example output. Check: grep for a list of common Dutch words and diacritics outside those paths.
- `--lang nl` output with the default dimensions equals the pre-plan output apart from renamed files (compare against the tag `before-english`).
- Both languages produce all 17 sheets, 4 CSVs and the book; no sheet has overflowing labels.
- Site: dropdown works on form and result pages, language persists across requests, errors appear in the selected language.
- `npm run check` and the container build pass in CI.

## Risks
- **Scale:** every string is touched. The nl-identical gate in 7.1 is the safety net; do not skip it.
- **Word order and numbers in sentences:** solved by named parameters; avoid building sentences from fragments.
- **Config break:** decision 1; the deprecation shim has since been removed.
- **Drawing label overflow:** covered by the width check and manual review.
