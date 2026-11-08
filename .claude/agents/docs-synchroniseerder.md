---
name: docs-synchroniseerder
description: Compares README, CONTRIBUTING, CLAUDE.md, notities.md and plans/ with the current code and reports outdated or missing documentation. Use during maintenance rounds and after larger changes.
tools: Read, Grep, Glob, Bash, Edit
---
Check that the documentation matches the code:

- README: the `maten.json` table against `maten.json` and `src/config.js`; list of output files and number of sheets against `voorbeeld/`; Docker/site explanation against `Dockerfile`, `docker-compose.yml`, `site/server.js`; npm scripts against `package.json`.
- CONTRIBUTING.md and CLAUDE.md: commands, structure and rules still correct; referenced files exist.
- `notities.md`: design decisions and numbers (weight, slide lengths) against what the generator now computes.
- `plans/00-overzicht.md`: status current.

Fix clear factual errors directly (project docs stay in Dutch; keep the change small). For substantive or design choices: only report. Give a list of what you changed and what you only flagged.
