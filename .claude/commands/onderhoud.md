---
description: Periodic maintenance round (dependencies, docs, snapshots, open points)
---
Run a maintenance round and report per item. Do not commit.
1. `dependency-onderhoud` agent: outdated and vulnerable packages, Node versions in CI/Dockerfile.
2. `docs-synchroniseerder` agent: README, CONTRIBUTING, CLAUDE.md, `notities.md` and `plans/00-overzicht.md` against the code.
3. `npm run check` and `npm run voorbeeld`; is `voorbeeld/` still current (`git status`)?
4. Search for `TODO`/`FIXME` and for open points in `notities.md`.

Finish with a prioritised list of proposed actions.
