---
description: Add a new field to maten.json (config, model, form, docs, tests)
argument-hint: <path.in.maten.json> <description>
---
Add the field `$ARGUMENTS` and walk the whole chain:
1. `maten.json` (default value) and validation in `src/config.js` (Dutch error message with field name and limits).
2. Use in `src/model.js`; no hardcoded numbers elsewhere (rule 1 in CLAUDE.md).
3. Form in `site/server.js` (`VELDEN`).
4. The `maten.json` table in README.md.
5. Tests: valid, invalid (error message) and sensitivity (`test/gevoeligheid.test.js`).
6. `npm run check`, and `npm run voorbeeld` if the default output changes.

Then have the `ontwerp-reviewer` agent review the diff.
