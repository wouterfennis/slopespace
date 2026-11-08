---
description: Periodic maintenance round (dependencies, docs, snapshots, open points)
---
Run a maintenance round and report per item. Do not commit.
1. `dependency-maintenance` agent: outdated and vulnerable packages, Node versions in CI/Dockerfile.
2. `docs-sync` agent: README, CONTRIBUTING, CLAUDE.md, `notes.md` and `plans/00-overzicht.md` against the code.
3. `npm run check` and `npm run example`; is `example/` still current (`git status`)?
4. Search for `TODO`/`FIXME` and for open points in `notes.md`.

Finish with a prioritised list of proposed actions.
