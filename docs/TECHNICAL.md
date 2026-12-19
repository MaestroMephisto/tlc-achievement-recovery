# Technical documentation

## Components

The Python CLI is the reference for validated repairs. The desktop Tkinter application calls the same Python functions. The static React interface sends user-selected `File` objects and operation parameters to a dedicated TypeScript Web Worker. It receives limited evidence, comparison rows, or a separately generated ZIP `Blob`. The interface uses an in-memory object URL for local downloads and has no backend, account integration, persistent save storage or upload path.

The Vite build bundles React and the native-stream distribution of zip.js 2.27.0 locally. It uses browser GZIP and raw DEFLATE support with zip.js worker creation disabled. The production app starts its save worker from a blob URL so it inherits the document's Content Security Policy. The policy blocks data connections from the page and the worker. Third-party notices ship with the build.

- `web/src/save-archive.ts` reads the container, validates paths and sizes, selects snapshots, and generates a new verified ZIP.
- `web/src/save-json.ts` parses strict JSON with source ranges, preserves large integers and floating-point tokens, and rewrites only targeted records.
- `web/src/recovery.ts` mirrors the Python repair rules. Unlike the CLI, the browser accepts An Honorable End only as the sole selected repair, with a separate confirmation. `web/src/catalog.ts` supplies user-facing names, effects and follow-up actions.
- `web/src/compare.ts` matches meaningful records by persistent identity and returns selected fields and warnings.
- `web/src/worker-api.ts` connects the operations to the worker. React renders the results and handles file selection and download.

## Archive and save validation

Supported input is a single-slot ZIP with stored or deflated regular files and directory entries. The textual value of `lastSavedFolder.txt`, without a BOM or surrounding whitespace, selects the active `Save_<timestamp>` directory. The timestamp may exceed JavaScript's safe integer range and always stays a string. Analysis and comparison can select historical snapshots. Repairs always target the active one.

The verified `.AlkSave` layout has a 1,074-byte header, including two little-endian 64-bit lengths, followed by a single GZIP member with zero flags. The decompressed block starts with a 21-byte prefix containing a 32-bit JSON byte length. The reader checks the ZIP member CRC, GZIP integrity and all three lengths. It rejects ambiguous entries, unsafe paths and unsupported forms before generating output. Repair checks every entry in the rebuilt ZIP against the corresponding source content, except for the verified replacement of the active `.AlkSave`.

The browser caps input and output ZIPs at 128 MiB, expanded ZIP data at 256 MiB, the expanded active save at 64 MiB, and the archive at 4,096 entries. The JSON parser also has a nesting limit. ZIP metadata and compression bytes can differ between implementations. The browser checks the text of entry comments after writing, even when it rewrites their encoding. The verified invariants are entry names and order, entry contents outside the active save, the slot pointer, untouched active save text, and the repaired decompressed data. The ZIP file selected by the user is opened read-only.

Untouched JSON text, including integer and float lexemes, is copied from source ranges. Unsafe integers are represented as `bigint`. UTF-8 length is calculated after encoding the new text. The reference Python patch replaces unique compact records in the source's literal UTF-8 or ASCII-escaped form. The TypeScript patch preserves lexical text within those records whenever a value stays the same. Both implementations reparse the patched JSON and require it to match the edited data model before compressing it. The field checks reject missing quest state fields and unexpected spawner components.

Both implementations require a boolean `true` for `m_IsWaveCleared`, numeric values of one for `m_CurrentSpawnCount` and `m_MaxUnitsAlivePossible`, and an empty array of spawned units. They report the same errors for the spawner layouts exercised in the regression suite. On other malformed inputs, TypeScript requires boolean `true` for `m_isSilent`, treats null entity-manager lists as empty, skips entities without `m_objectGUID` when locating a spawner, uses a more limited fold for comparing ZIP paths than Python's Unicode case folding, and limits JSON nesting to 128 levels. Parity is checked against Python on the real and synthetic fixtures.

## Semantic comparison

The comparator aligns known progression data by scene identity, entity ID, component type, quest GUID, element save ID, signed statistic hash and item type. It represents absent values and warns if a repeated identifier or fallback name makes pairing ambiguous. It ignores fields outside the allowlist, including cameras, coordinates, screenshots and clocks. The view and local export cap the number of comparable changes and omit the original save payload and snapshot timestamps.

## Build and verification

Use Node.js 24 and Python 3.11–3.14. Run these commands in `web/`.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run test:regression
npm run build
npm run check:dist
npx playwright install chromium firefox webkit
npm run test:e2e
```

Use `npm run preview` to review the production build on localhost. Use `PYTHON` to select a Python interpreter for regression and browser tests and `PLAYWRIGHT_CHROMIUM_CHANNEL=msedge` to run the Chromium project with an installed Edge. The E2E suite, including the worker CSP check, passed on Windows in Edge, Playwright Firefox and Playwright WebKit. WebKit covers Safari’s browser engine. Testing the Safari application itself requires a separate run on macOS. The Python CLI and desktop suite runs from the repository root with `python -m unittest discover -s tests -v`.

The local real dataset contains 16 ZIPs and 18 snapshot records with an integrity manifest and historical outcomes from one PC playthrough. Maintainers who have the dataset can keep it under the ignored `tests/fixtures/real/` directory. The Python and web suites run the historical checks when its manifest is present. Public CI tests all eight repairs with generated synthetic saves and covers malformed framing, exact number retention, UTF-8, long pointers and unsupported ZIP entries. Playwright also uses synthetic fixtures. The macOS CI jobs skip the tests that open a Tk window because those tests require a desktop session. These are structural checks. Actual platform awards were checked during the original manual experiments.

## GitHub Pages

The Vite base path is `/tlc-achievement-recovery/`. [TLC Achievement Recovery on GitHub Pages](https://maestromephisto.github.io/tlc-achievement-recovery/) uses GitHub Actions as its publishing source. On a push to `main`, deployment waits for the Python matrix and the web job, including the browser tests. The uploaded Pages artifact is restricted to `web/dist` and checked against a static asset allowlist. Private regression data and backups stay outside the published repository and all downloads.
