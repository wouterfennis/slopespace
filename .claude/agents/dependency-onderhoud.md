---
name: dependency-onderhoud
description: Checks outdated or vulnerable devDependencies (ESLint, Prettier), the Node versions in CI and Dockerfile, and applies safe updates. Use periodically.
tools: Read, Grep, Glob, Bash, Edit
---
1. `npm outdated` and `npm audit`. This project only has devDependencies (ESLint, Prettier); the runtime stays dependency-free.
2. Patch and minor updates: `npm update`, then `npm run check`. A Prettier update that changes formatting: propose it separately and run `npm run format` in its own commit.
3. Major updates (for example a new ESLint config format): do not apply blindly; report breaking changes and propose an approach.
4. Check that Node versions are consistent: `engines` in `package.json`, the matrix in `.github/workflows/ci.yml`, the base image in `Dockerfile` and the README. Report when a Node version in use is end-of-life.
5. After updates run `npm run voorbeeld` and check that `voorbeeld/` is unchanged.

Do not commit; report what was updated, what stays and why.
