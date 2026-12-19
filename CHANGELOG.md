# Changelog

## v0.2.0

- Added the React and TypeScript web app with read-only analysis and semantic comparison, plus repair preview and verified ZIP download. A Web Worker processes selected files locally.
- Validated the TypeScript port against Python with 16 minimal regression archives and synthetic malformed and precision cases. Added browser tests for Analyze, Compare and Repair.
- Published the web app with a GitHub Pages deployment gated by Python and web CI. Public CI uses synthetic saves and Pages serves only the built site.
- Added a Tkinter window for read-only inspection and preparation of a disposable test ZIP, using the existing recovery routines.
- Added a desktop download with the Python CLI, the Tkinter launcher and the recovery guides. Real saves and private regression data stay outside the distribution.
- Grouped the recovery guides in `guides/` and added German, Spanish and French editions.

## v0.1.0

- Added read-only save inspection and eight repair options for previously earned objectives. Included a read-only diagnostic for Warrior Within.
- Preserved the replay and rollback behavior developed during the original manual recovery.
- Added checked ZIP/GZIP and JSON parsing, decompression size limits, and atomic publication to an unused output path. The input archive is read-only and its SHA-256 is checked before producing the final ZIP.
- Added English and Italian guides, an MIT license, synthetic tests and a GitHub Actions test matrix.
