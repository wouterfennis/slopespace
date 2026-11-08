# Plan 08 - PDF output

## Goal
A real PDF of the drawing book (A3 landscape, all sheets), in the selected language, from both the CLI and the website.

## Starting point
- The book is one HTML file with `@page { size: A3 landscape }`; users print it to PDF from a browser. There is no PDF generation in the repo.
- The repo has no runtime dependencies, and the container image is small (node:22-alpine).

## Status
Done with option A (see the tasks below). Verified: Podman build with `WITH_PDF=1` (image 987 MB), running as user `node` with `--pdf`; also the PDF with Edge on Windows (19 pages = 17 sheets + 2 text pages, A3 landscape).

## Depends on
Plan 07 (English codebase, `--lang`, language dropdown). The PDF is generated from the HTML book, so it follows the language for free.

## Decision for the user (before starting)
How to produce the PDF:
- **A (recommended):** headless Chromium (`chromium --headless --print-to-pdf` on the generated HTML). Same result as printing from a browser, any language, no JS dependencies. Cost: roughly 200-300 MB larger container image, slower first render.
- **B:** `pdfkit` + `svg-to-pdfkit`. Smaller image, but the repo loses its zero-dependency property and SVG fidelity must be verified (fonts, halos, dashed lines).
- **C:** no server-side PDF; a "Print / save as PDF" button that opens the book. Cheapest, but not a real download.

## Tasks (written for option A; adjust if another option is chosen)

### 8.1 PDF module
- `src/output/pdf.js`: `renderPdf({ htmlFile, pdfFile })` using `execFile` with fixed arguments (`--headless --no-sandbox --disable-gpu --print-to-pdf=<file> --no-pdf-header-footer file://<html>`), a 60 s timeout, and a clear error when Chromium is not installed.
- CLI: `--pdf` flag writes `drawing-book.pdf` next to the HTML. Without Chromium it fails with an explanation instead of a stack trace.

### 8.2 Container
- `apk add chromium` (fonts included), optionally behind a build argument `WITH_PDF=1` so the small image stays available.
- Verify it runs as the non-root `node` user and under Podman (`--no-sandbox` is needed in an unprivileged container).

### 8.3 Website
- "Download PDF" on the result page, per selected language, generated on first request and cached in the result folder.
- Only one render at a time (simple queue), a request timeout, and a limit on how many PDFs can be requested per minute; rendering is much heavier than the SVG generation.

### 8.4 Tests
- Unit test with a fake renderer for argument building and error handling.
- Optional integration test, skipped when Chromium is not available: page count equals sheets + 2 text pages, page size is A3 landscape, text is selectable.

### 8.5 Docs
- README: PDF section, image-size note, Podman/Docker flags.

## Acceptance
- PDF downloadable from CLI and site in both languages, identical in content to the HTML book.
- Container image builds with and without the PDF option; health check still passes.
- `npm run check` stays green without Chromium installed.

## Risks
- Image size and attack surface of Chromium; mitigated by the build argument and only rendering our own generated HTML (no user-supplied URLs).
- Render time and memory on small hosts; mitigated by the queue and timeout.
