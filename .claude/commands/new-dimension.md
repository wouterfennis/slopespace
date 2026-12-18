---
description: Add a new field to dimensions.json (config, model, form, docs, tests)
argument-hint: <path.in.dimensions.json> <description>
---
Add the field `$ARGUMENTS` and walk the whole chain:
1. `dimensions.json` (default value) and validation in `src/config.ts` (error message with field name and limits).
2. Use in `src/model/` (via `makeSettings` in `src/config.ts`); no hardcoded numbers elsewhere (rule 1 in CLAUDE.md).
3. Form in `site/server.ts` (`FIELDS`).
4. The `dimensions.json` table in README.md.
5. Tests: valid, invalid (error message) and sensitivity (`test/sensitivity.test.ts`).
6. `npm run check`, and `npm run example` if the default output changes.

Then have the `design-reviewer` agent review the diff.
