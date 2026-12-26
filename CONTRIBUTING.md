# Contributing

Thanks for wanting to help. This project is small; an issue or pull request is always welcome.

## Before you start

- Check whether there is already an [issue](https://github.com/wouterfennis/slopespace/issues) about it. For a larger change (for example a different design, such as a middle divider with four drawers) open an issue first to agree on the direction.
- There is no build step: Node runs the source directly, and TypeScript (`npm run typecheck`) only checks it. You need [Node.js](https://nodejs.org) 26 or newer.

## Getting started

```
npm install
npm run check      # formatting, lint, type check and tests
npm run example    # generates example/nl and example/en with the default dimensions
```

## What we ask

- **Keep `npm run check` green.** It also runs in CI (latest Node LTS).
- **Formatting:** `npm run format` (Prettier). Code, identifiers, comments and documentation are in English. Texts shown to users (drawings, book, CSVs, error messages) live in the Dutch and English catalogues in `src/i18n/`; add a key to both (`t('key', { param })`, named parameters) instead of writing text in code. A test checks that both catalogues match.
- **Tests for behaviour:** new logic gets a test in `test/`. A bugfix gets a test that fails without the fix.
- **Snapshots:** if the cut list, sheet layout or parts list changes deliberately, run `npm run test:update` and explain in the pull request what changes and why.
- **Example:** if the output for the default dimensions changes, run `npm run example` and include `example/` in the same commit.
- **Dimensions from `dimensions.json` do not belong hardcoded in texts or drawings.** Derive them from the model (see `src/model/`); fixed design choices are in `src/constants.ts`.
- **Small and focused:** one topic per pull request.
- **Commit messages:** [Conventional Commits](https://www.conventionalcommits.org) (`feat: ...`, `fix: ...`, `docs: ...`, `feat!: ...` for a breaking change). [Release Please](.github/workflows/ci.yml) reads them after every merge to `main` to pick the next version and write `CHANGELOG.md`; merging its release pull request publishes the release. A squash merge uses the pull request title, so give that the same form.

## Security

Do not report a vulnerability in a public issue; see [SECURITY.md](SECURITY.md).

## Design and safety changes

The drawings have not been physically tested (see the README). For changes to construction, slides or load capacity: explain what the choice is based on, preferably with a source or your own measurement.

## License

By contributing you agree that your contribution falls under the project's [MIT license](LICENSE).
