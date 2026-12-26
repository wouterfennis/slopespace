# Slopespace – working agreements for Claude

Generator (Node.js ≥ 26, no runtime dependencies) that turns `dimensions.json` into a drawing book for a
two-drawer unit under a sloped roof ("knieschot", knee wall): SVG sheets, `drawing-book.html` (HTML) and four CSV files.
See [README.md](README.md) for usage and [CONTRIBUTING.md](CONTRIBUTING.md) for contribution rules.

## Language
The project is **English**: identifiers, code comments, commit messages and project docs (README, CONTRIBUTING, notes,
plans, `.claude/`). All user-visible text (drawings, book, CSVs, messages) comes from the catalogues in
`src/i18n/` (`nl.ts`, `en.ts`): never put Dutch or English prose directly in code, use `t('key', { param })` with named
parameters, and keep both catalogues in sync (a test checks keys and parameters). `--lang nl|en` selects the language
(default `en`; CSV files are always English; see [plan 07](plans/07-english-and-bilingual.md) for what is left). Old commit messages stay Dutch.

## Commands
- `npm run check` – Prettier check, ESLint, type check (`tsc`) and tests. Must be green before every commit (also runs in CI on the latest Node LTS, after `npm audit --audit-level=high`).
- `npm run format` – apply Prettier.
- `npm run typecheck` – type check with `tsc` (no output files: Node runs the source directly, see [plan 09](plans/09-typescript.md)).
- `npm test` / `npm run test:update` – run tests / deliberately update snapshots.
- `npm run test:coverage` – tests with an lcov report in `coverage/`; SonarQube Cloud (`.github/workflows/sonarqube.yml`, `sonar-project.properties`) uses it.
- `npm run example` – regenerate `example/nl` and `example/en` with the default dimensions.
- `npm run logo` – rebuild `docs/branding/*.svg` (README logo) from the mark in `src/logo.ts`; a test fails when they are stale.
- `node generate.ts [dimensions.json] [output dir] [--lang nl|en] [--pdf] [--verbose]` – run the generator. `out/` is gitignored.
- `npm run site` – web server (`site/server.ts`), also shipped as a Docker image (Podman works too).

## Structure
- `src/config.ts` reads/validates dimensions · `src/model/` computes everything (geometry, cabinet, parts, screws) · `src/limits.ts` form limits for the site · `src/constants.ts` fixed design choices · `src/i18n/` translator and text catalogues
- `src/pages/*` drawing sheets · `src/svg.ts`, `src/page.ts` drawing helpers · `src/output/*` CSV/HTML/PDF (headless Chromium)/parts list/weight/assembly
- `src/nesting.ts`, `src/sheet-layout.ts` sheet layout and saw cuts
- `test/` unit, sensitivity, smoke and snapshot tests; `test/snapshot/*.csv` are the expected outputs
- `src/logo.ts` the logo mark (site header, title block and drawing book) · `docs/branding/` logo files for the README and the outlined name
- `plans/` improvement plans (history and ongoing work) · `notes.md` design decisions and open risks

## Rules you must not break
1. **No hardcoded dimensions or numbers in texts/drawings.** Derive them from the model; fixed design choices belong in `src/constants.ts`.
2. **Behaviour changes need a test.** A bugfix gets a test that fails without the fix.
3. **Change snapshots deliberately only.** A differing snapshot is a suspected bug first. Only after verifying, run `npm run test:update` and explain what changes and why.
4. **If output for the default dimensions changes, run `npm run example` and commit `example/` in the same commit.** The README images point to it.
5. **Changes to construction, drawer slides or load capacity** (see `notes.md`): the drawings have not been physically tested. State the assumption/source and ask the user when in doubt.
6. No new runtime dependencies; devDependencies are only ESLint, Prettier and the TypeScript tooling (`typescript`, `@types/node`, `typescript-eslint`).
7. Small and focused: one topic per commit.

## Git
Only commit or push when asked. Commit messages and PR titles follow Conventional Commits (`feat:`, `fix:`, `docs:`, ...):
Release Please (last job of `.github/workflows/ci.yml`, after a merge to `main`) derives the version and `CHANGELOG.md` from them.

## Tools in `.claude/`
- Commands: `/check`, `/update-example`, `/maintenance`, `/new-dimension`
- Agents: `design-reviewer`, `snapshot-analyst`, `docs-sync`, `dependency-maintenance`
