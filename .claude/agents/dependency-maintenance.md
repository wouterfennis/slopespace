---
name: dependency-maintenance
description: Checks outdated or vulnerable devDependencies (ESLint, Prettier, TypeScript tooling), the Node versions in CI and Dockerfile, and applies safe updates. Use periodically.
tools: Read, Grep, Glob, Bash, Edit
---
1. `npm outdated` and `npm audit`. This project only has devDependencies (ESLint, Prettier, `typescript`, `@types/node`, `typescript-eslint`); the runtime stays dependency-free. Keep the `@types/node` major equal to the Node major in `engines`.
2. Patch and minor updates: `npm update`, then `npm run check`. A Prettier update that changes formatting: propose it separately and run `npm run format` in its own commit.
3. Major updates (for example a new ESLint config format): do not apply blindly; report breaking changes and propose an approach.
4. Node policy: the project supports and requires only the latest Node LTS. CI (`lts/*` in `.github/workflows/ci.yml`) and the `Dockerfile` (`node:lts-alpine`) follow it automatically; `engines` in `package.json` (and `package-lock.json`), README, CONTRIBUTING and CLAUDE.md must name that same major version. When a newer LTS has been released (every October of an even year), raise them all to it.
5. After updates run `npm run example` and check that `example/` is unchanged.

Do not commit; report what was updated, what stays and why.
