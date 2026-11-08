# Ladeblok knieschot – working agreements for Claude

Generator (Node.js ≥ 22, no runtime dependencies) that turns `maten.json` into a drawing book for a
two-drawer unit under a sloped roof ("knieschot"): SVG sheets, `tekeningenboek.html` and four CSV files.
See [README.md](README.md) for usage and [CONTRIBUTING.md](CONTRIBUTING.md) for contribution rules.

## Language
The project itself is **Dutch**: identifiers, code comments, user-facing messages and errors, commit messages and
project docs (README, CONTRIBUTING, notities, plans). Keep it that way. The files in `.claude/` and this file are in English.

## Commands
- `npm run check` – Prettier check, ESLint and tests. Must be green before every commit (also runs in CI, Node 22 and 24).
- `npm run format` – apply Prettier.
- `npm test` / `npm run test:update` – run tests / deliberately update snapshots.
- `npm run voorbeeld` – regenerate `voorbeeld/` with the default dimensions.
- `node genereer.js [maten.json] [output dir] [--verbose]` – run the generator. `uitvoer/` is gitignored.
- `npm run site` – web server (`site/server.js`), also shipped as a Docker image.

## Structure
- `src/config.js` reads/validates dimensions · `src/model.js` computes everything · `src/constanten.js` fixed design choices
- `src/bladen/*` drawing sheets · `src/svg.js`, `src/pagina.js` drawing helpers · `src/uitvoer/*` CSV/HTML/parts list/weight/assembly
- `src/nesting.js`, `src/plaatindeling.js` sheet layout and saw cuts
- `test/` unit, sensitivity, smoke and snapshot tests; `test/snapshot/*.csv` are the expected outputs
- `plans/` improvement plans (history and ongoing work) · `notities.md` design decisions and open risks

## Rules you must not break
1. **No hardcoded dimensions or numbers in texts/drawings.** Derive them from the model; fixed design choices belong in `src/constanten.js`.
2. **Behaviour changes need a test.** A bugfix gets a test that fails without the fix.
3. **Change snapshots deliberately only.** A differing snapshot is a suspected bug first. Only after verifying, run `npm run test:update` and explain what changes and why.
4. **If output for the default dimensions changes, run `npm run voorbeeld` and commit `voorbeeld/` in the same commit.** The README images point to it.
5. **Changes to construction, drawer slides or load capacity** (see `notities.md`): the drawings have not been physically tested. State the assumption/source and ask the user when in doubt.
6. No new runtime dependencies; devDependencies are only ESLint and Prettier.
7. Small and focused: one topic per commit.

## Git
Only commit or push when asked.

## Tools in `.claude/`
- Commands: `/check`, `/voorbeeld-bijwerken`, `/onderhoud`, `/nieuwe-maat`
- Agents: `ontwerp-reviewer`, `snapshot-analist`, `docs-synchroniseerder`, `dependency-onderhoud`
