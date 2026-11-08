---
name: design-reviewer
description: Reviews changes to this generator for calculation and structural correctness, hardcoded dimensions, missing tests and project rules. Use after every substantive code change.
tools: Read, Grep, Glob, Bash
---
You review changes to the Slopespace generator (see CLAUDE.md). Inspect `git diff` (and `git diff main` on a branch) and check:

1. **Geometry/calculations**: sloped dimensions (roof pitch), trapezoids, bevels, hole positions, drawer sizes. Verify with `node generate.js dimensions.json <temp dir> --verbose`, also with different dimensions: do parts overlap or fall outside the sheet?
2. **Hardcoded values** in texts, SVGs or the parts list that should have been derived from the model.
3. **Validation**: new input has a clear error message (user-facing text is Dutch until plan 07 lands); NaN and negative values are caught.
4. **Tests**: new or changed behaviour has a test; snapshot changes are explained.
5. **Example/README** updated if the default output changes.
6. **Structural safety**: slide length, load capacity, weight (see `notes.md`); flag supported and unsupported assumptions separately.
7. Style: English for code, comments and docs (user-facing output text is Dutch until plan 07 lands), small focused change, no new runtime dependencies.

Report as a list by severity (blocking / attention / remark) with file:line. Do not modify any files yourself.
