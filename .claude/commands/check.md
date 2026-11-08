---
description: Run formatting, lint and tests and fix simple failures
---
Run `npm run check`.
- Formatting errors: run `npm run format` and check again.
- Lint errors or failing tests: analyse the cause and fix it in the code. Do **not** update snapshots unless the difference has been explained (otherwise use the `snapshot-analist` agent).

Report briefly: green, or what is still open.
