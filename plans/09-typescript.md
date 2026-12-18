# Plan 09 - TypeScript

## Goal
1. All code (`generate`, `src/`, `site/`, `scripts/`, `test/`) is TypeScript and is type-checked in `npm run check` and CI.
2. There is still **no build step**: Node runs the `.ts` files directly (type stripping is on by default in Node 26),
   so `node generate.ts`, `npm run site`, the Docker image and the tests run the source as it is.
3. Output does not change: every SVG, `drawing-book.html` and CSV file stays byte-identical for every language. The
   snapshot tests and `example/` are the safety net. If anything in them changes, that is a bug in the migration.
4. The types describe the domain: dimensions, the model (geometry, cabinet, parts, screws), sheet layout and the i18n
   catalogues. They are not just `any` added to make the compiler pass.

## Starting point
- About 7,700 lines of CommonJS JavaScript in 44 files (`require`/`module.exports`, `'use strict'`, `__dirname`).
- No types: no JSDoc annotations, no `tsconfig.json`/`jsconfig.json`.
- devDependencies are ESLint and Prettier only (CLAUDE.md rule 6). Type checking needs `typescript`, which breaks
  that rule. This is decision 1.
- Three dynamic `require` calls with template strings: `test/property.test.js:19`,
  `test/regressions.test.js:376` and `test/unit.test.js:236`.
- `site/server.js` has an inline browser `<script>` in a template string. That code is a string, so it is not affected.

## Decisions for the user (before starting)
1. **Change rule 6.** Allow `typescript`, `@types/node` and `typescript-eslint` as devDependencies. There are still
   no runtime dependencies. Proposal: yes. Without `typescript`, the types are only checked in the editor, not in CI.
2. **`.ts` files or JSDoc in `.js`?** Proposal: real `.ts` files. JSDoc with `checkJs` gives the same checking
   without renaming files, but domain types (`Model`, `Part`, catalogue keys) are much harder to read and write as
   JSDoc comments. Both options need `typescript` for CI.
3. **Entry point name.** `generate.js` becomes `generate.ts`, so the command becomes `node generate.ts ...`. This
   affects README, `generate.cmd`, CLAUDE.md, `scripts/` and the site. Proposal: rename it. Keeping a one-line
   `generate.js` that imports `generate.ts` is the alternative.
4. **Strictness.** Proposal: `strict: true` from the end of phase 9.4. Phases 9.2 and 9.3 may start less strict and
   tighten per folder.
5. **Unit-safe numbers (9.6).** A branded `Mm` type would stop millimetres from being mixed with degrees, counts or
   kilograms. Proposal: only if such a mix-up has actually caused bugs. It touches almost every signature, which is a
   lot of churn for a risk the tests already cover.

## Not in this plan: object-oriented / DDD style
Considered and rejected (2026-12-18). The generator is a pure pipeline (`dimensions.json` → `config` → `buildModel`
→ pages and output) with no changing state, persistence or users acting on entities. Aggregates, repositories and
domain events solve problems this project does not have. Pure functions that return plain data are what keep the
snapshot, sensitivity and property tests simple. The useful DDD ideas are part of this plan instead: a shared domain
language (already there: cabinet, geometry, parts, screws, sheet layout), explicit types for the model, and input that
is validated once at the edge (9.3, 9.5). Revisit this if the project gains real behaviour, such as saved projects,
accounts, ordering, or several product types with their own rules.

## Constraints from Node's type stripping
Node only *removes* types. It does not compile, so the code may only use TypeScript syntax that can be erased:
- no `enum`, `namespace` with code, constructor parameter properties or `import x = require()`
  (`erasableSyntaxOnly` in `tsconfig.json` enforces this);
- type-only imports must say so: `import type { Model } from './model/index.ts'` (`verbatimModuleSyntax`);
- relative imports use the real extension: `./util.ts` (`allowImportingTsExtensions`);
- `tsc` only checks (`noEmit`). Nothing is written to disk.

Proposed `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "esnext",
    "module": "nodenext",
    "noEmit": true,
    "strict": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,
    "allowImportingTsExtensions": true,
    "types": ["node"],
    "skipLibCheck": true
  },
  "include": ["generate.ts", "eslint.config.js", "src", "site", "scripts", "test"]
}
```

## Phases
Each phase is one or more commits with one topic each (rule 7). `npm run check` passes after every commit, and the
snapshots and `example/` stay unchanged.

### 9.1 CommonJS to ES modules (still `.js`)
- `"type": "module"` in `package.json`; `require`/`module.exports` become `import`/`export`, with explicit `.js`
  extensions; remove `'use strict'`.
- `__dirname` becomes `import.meta.dirname`, and `require.main === module` becomes `import.meta.main`.
- The three dynamic `require` calls become a static lookup table of imports. Keep it simple: there are only two
  locales and a short list of pages.
- ESLint `sourceType: 'module'`, and remove `require`/`module`/`__dirname` from the globals.
- Why first: with CommonJS, TypeScript would type every `require` as `any`. ES modules are what makes the types flow
  between files. Doing this in `.js` keeps the diff about modules only.

### 9.2 Tooling
- Add the devDependencies from decision 1, plus `tsconfig.json` with `allowJs: true` and `checkJs: false`.
- Add `npm run typecheck` (`tsc`), and make `npm run check` run format, lint, typecheck and test.
- ESLint: switch to `typescript-eslint`, keeping the current rules (`curly`, `one-var`, `prefer-template`,
  `prefer-const`, `no-nested-ternary`).
- Widen the Prettier, test and SonarQube globs to `.ts` (`sonar.sources`, `test/*.test.ts`).
- Update rule 6 in CLAUDE.md and CONTRIBUTING.

### 9.3 Domain types
New `src/types.ts`, written from the code rather than guessed:
- `Dimensions`: the validated shape of `dimensions.json` (`installation`, `ceiling`, `layout`, `slides`, `sheet`,
  optional `project`, `drawers`). `src/config.ts` returns it.
- **Validate at the edge, trust inside.** Parsed JSON (from the file and from the site form) is `unknown`. Only
  `config` narrows it to `Dimensions`, and it rejects what does not fit. Code after `config` takes `Dimensions` or
  `Settings` and does not check the input again. Checks that `config` does not cover yet move into `config` (with a
  test, rule 2), not into the model.
- `Model` and its parts: geometry, cabinet, `Part` (named parts, grain, edges), screws, check results.
- Sheet layout: `Sheet`, `Placement`, `SawCut`.
- i18n: `type MessageKey = keyof typeof en`, with typed parameters per key if that stays readable, and
  `nl satisfies Catalogue`. Keep the parity test: it also checks parameter names in the strings.

### 9.4 Rename to `.ts`, bottom-up
Rename and type one layer per commit, so a mistake is easy to find:
1. `src/constants`, `src/util`, `src/hardware`, `src/limits`, `src/config`
2. `src/i18n/*`
3. `src/model/*`
4. `src/nesting`, `src/sheet-layout`
5. `src/svg`, `src/page`, `src/pages/*`
6. `src/output/*`
7. `site/*`, `scripts/*`, `generate` (decision 3). `eslint.config.js` stays JavaScript: ESLint only loads a
   TypeScript config with an extra loader package or an experimental flag.
8. `test/*`

When everything is `.ts`, remove `allowJs` and turn on `strict` (decision 4). Avoid `any`: if a value really is
unknown (for example the parsed JSON before validation), use `unknown` and narrow it in `config`.

### 9.5 Model structure
Do this after 9.4, so `tsc` lists every place that has to change.
- `buildModel` (`src/model/index.ts`) spreads `...geometry` into the top level, so the model is one flat object with
  fields from several sources (`model.hasTop`, `model.backPanelInnerAt`, next to `model.cabinet`). Make it
  `model.geometry.*`, like `model.cabinet`, so every field has one clear owner. One commit, with no change in output.
- Group the remaining top-level fields by what they describe (screws, side wall, parts lookup) only where that makes
  the `Model` type easier to read. Don't add nesting for its own sake.
- Keep the model plain data plus the existing pure helper functions (`part`, `numberOf`, `jointScrewsAt`). No
  classes (see "Not in this plan").

### 9.6 Unit-safe numbers (optional, decision 5)
- `type Mm = number & { readonly __unit: 'mm' }`, with one constructor at the edge (`config`) and in
  `src/constants.ts`. Do the same for degrees if angles are involved.
- Start with the model's public fields, and keep internal arithmetic as plain `number` where branding only adds
  casts.

### 9.7 Docs and distribution
- README, CONTRIBUTING, CLAUDE.md (commands, structure, "Node.js ≥ 26, no runtime dependencies"), `generate.cmd`.
- Dockerfile: `COPY package.json dimensions.json generate.ts ./`. Node strips types at runtime, so nothing else
  changes. Check that the image still starts and answers `/health`.
- `.claude/` commands and agents that name `.js` files.
- `notes.md`: record why there is no build step (type stripping) and the erasable-syntax rule.
- Update this plan's status and `00-overview.md`.

## Checks per commit
- `npm run check` passes (format, lint, typecheck, tests).
- `npm run example` gives no diff in `example/`, and `node generate.ts dimensions.json out --lang nl` gives no diff
  either.
- `npm run test:coverage` still writes `coverage/lcov.info` with `.ts` paths for SonarQube. Type stripping keeps line
  and column positions, so coverage lines match the source.
- After 9.7: build the Docker image and check `/health` and one generated drawing book.

## Risks
- **Type-checking cost.** If `tsc` gets slow, `--incremental` can help. Not expected at this size.
- **Partial types that hide bugs.** A wrong `as` cast is worse than no type. Review casts with the `design-reviewer`
  agent after phases 9.3, 9.4 and 9.5.
- **Hidden runtime changes.** Type stripping leaves code as it is, but rewriting code to satisfy `strict` (for
  example `?? 0` for a value that can be `undefined`) can change output. Any such change gets its own commit and,
  if it fixes a real bug, a test (rule 2).
- **Only the latest Node LTS is supported.** Type stripping is unflagged in Node 26, the current required version,
  so the `engines` field does not change.

## Status
- **9.1 done:** `"type": "module"`, all `require`/`module.exports` are `import`/`export`, the
  inline and dynamic `require` calls in the tests are static imports (`catalogs[locale]` for the catalogues), and
  `__dirname`/`require.main` are `import.meta.dirname`/`import.meta.main`. Output is byte-identical (both languages),
  `npm run example` and `npm run logo` give no diff, and the site starts and answers `/health`.
- **Decisions** (2026-12-18): 1 yes, 2 real `.ts` files, 3 rename to `generate.ts`, 4 `strict` at the end of 9.4,
  5 skip `Mm` (9.6) unless unit mix-ups cause bugs.
- **9.2 done**: `typescript` 6, `@types/node` 26 and `typescript-eslint` 8; `tsconfig.json` (`allowJs`, `strict: false` for
  now); `npm run typecheck` is part of `npm run check`; ESLint applies `typescript-eslint` to `*.ts`; Prettier, test
  and coverage globs include `.ts`. SonarQube needs no change (it analyses `.ts` in the same folders). Rule 6 in
  CLAUDE.md, CONTRIBUTING, README and the dependency-maintenance agent are updated, and `npm run typecheck` is on
  the allow list in `.claude/settings.json`.
- **9.3 done**: `src/types.ts` with the types of the input (`Dimensions`, `Settings`), translation (`Translator`,
  `MessageKey = keyof typeof en`), model (`Geometry`, `Cabinet`, `Drawer`, `Part`, `Model`), check measurements, sheet
  layout (`Item`, `PlacedItem`, `Cut`, `SheetLayout`, `Nesting`) and drawing sheets (`Page`, `PageContext`).
  `test/types.test.ts` ties them to the code: tsc checks that the real objects fit the types, and the test checks that
  the types list every key the objects have (default dimensions, battens, no flat ceiling). Two gaps are marked
  `@ts-expect-error` until 9.4: the translator's `locale` and the outlines are inferred as `string` and `any[][]` from
  JavaScript. Found while writing the types, for 9.4: `Part.grain`/`number` and `SheetEntry.percent` are added after
  the object is created, and `SheetLayout.order` after packing, so the types mark `percent` and `order` optional for
  now. Making `loadConfig`/`validate` go from `unknown` to `Dimensions` is part of 9.4 (`config.ts`).
- **9.4 done.** Layer 1: `constants`, `util`, `hardware`, `limits`, `config` are `.ts`. `loadConfig` parses
  to `unknown` and `validate` is an assertion function (`asserts config is Dimensions`), the one place where input
  becomes trusted. The i18n test now also scans `.ts` files for used keys. `limits.ts` has a third
  `@ts-expect-error` for the translator's `locale`, which goes with layer 2 (i18n).
  Layer 2 done: `src/i18n/*.ts`. `createTranslator` takes a `string` (command line, cookie, browser) and narrows it
  to `Locale`; `t` only accepts a `MessageKey`. `nl.ts` `satisfies Record<MessageKey, string>`, so tsc refuses a
  missing or extra Dutch key. The `locale` workarounds in `limits.ts` and `test/types.test.ts` are gone. Typing the
  translator found a bug, fixed in its own commit: `--lang constructor` crashed instead of "Unknown language".
  Layer 3 done: `src/model/*.ts`. Parts are built as `NewPart` and get `grain` and `number` in one `map` instead of
  being changed afterwards; outlines are `Polygon` (`[number, number][]`). `test/types.test.ts` needs no
  `@ts-expect-error` any more.
  Layer 4 done: `nesting.ts`, `sheet-layout.ts`. `SheetLayout.order` and `SheetEntry.percent` are now required: `pack`
  returns new sheets with the winning order, and each sheet entry is created with its percentage.
  Layer 5 done: `svg.ts`, `page.ts`, `pages/*.ts`. Drawing-only types (`DrawOptions`, `TextOptions`, `Projection`,
  `ExplodedItem`) live in `svg.ts`, the part drawing types (`PartDrawing`, `Hole`, ...) in `pages/parts.ts`. Object
  literals inside a conditional spread get no contextual type, so they use `satisfies`. `ExplodedItem.number` is
  optional: the overview draws without callouts. Inner helpers of the pages are still untyped until `strict`.
  Layer 6 done: `src/output/*.ts`. Output-only types stay in their module (`DrawerWeights`/`WeightTable` in `weight.ts`,
  `Row` in `csv.ts`, `Assembly`, `PageSvg`).
- **Bug found, not fixed yet (needs its own commit with a test; [issue #7](https://github.com/wouterfennis/slopespace/issues/7)):** `renderPdf` passes `detached` to `execFile`, but
  `execFile` does not pass it on to `spawn` (checked in the Node 26 source), so Chromium never gets its own process
  group. On a timeout, `killGroup`'s `process.kill(-pid)` fails silently and Chromium's helper processes can keep
  running (Linux and the container; not Windows). Fix: start Chromium with `spawn` and `detached`, with a test that
  the timeout path kills the group.
- Layer 7 done: `generate.ts`, `site/*.ts`, `scripts/*.ts`; the command is now `node generate.ts`. All references
  (README, CLAUDE.md, SECURITY.md, Dockerfile, `package.json`, `generate.cmd`, `dimensions.json`, SonarQube, agents)
  follow. Checked: the container image builds and serves `/health` and a generated result. The allow rule in
  `.claude/settings.json` is now `Bash(node generate.ts)`.
- Layer 8 done: `test/*.ts`; `npm test` runs `test/*.test.ts`. Tests that pass an invalid key or part id on purpose
  mark it with `@ts-expect-error`, so they still check that the runtime refuses it; fake `Svg` and `execFile`
  objects are typed as fakes. Only `eslint.config.js` is still JavaScript.
  Last step: `strict: true`, `allowJs` removed. No `any` in the code. Nine non-null assertions (`!`) in the source,
  each with the reason it holds (e.g. `ORDERS` is not empty, a part with `pairEdge` has an outline); the tests use
  `!` for response headers and lookups they are about to check. Output is byte-identical.
- **9.5 done.** `buildModel` returns `geometry` as its own field instead of spreading it, and `Model` no longer
  extends `Geometry`. `tsc` listed every place that read a geometry field from the top level (nine source files,
  four tests); they now read `model.geometry`. `test/types.test.ts` checks `Geometry` separately. The other 13
  top-level fields (cabinet, screws, side wall, parts lookup) each have one clear meaning, so they are not grouped
  further. Output is byte-identical.
- **9.6 skipped** (decision 5): no `Mm` brand; no unit mix-up has caused a bug.
- **9.7 done.** The docs were updated along with each layer (README, CONTRIBUTING, CLAUDE.md, SECURITY.md, Dockerfile,
  `generate.cmd`, `.claude/` agents and commands). `notes.md` records why there is no build step and the
  erasable-syntax rule. **Plan 09 is done**, except the PDF bug in issue #7, which is separate from the migration.
