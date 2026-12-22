# Technical documentation

See the [crystal counter example](SAVE_INVESTIGATION.md#crystals) and the [timeline of failed and successful attempts](SAVE_INVESTIGATION.md#timeline) for the evidence behind the current repairs.

## Desktop setup

On Windows x64, the [portable EXE and per-user MSI](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) include Python and Tkinter. The installer places the same executable under `%LOCALAPPDATA%\TLC Achievement Recovery` and creates a Start menu shortcut. Both formats use the same language preferences.

The [Python edition](../README.md#graphical-interface) needs Python 3.11–3.14 and Tkinter. Extract the [desktop ZIP](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest/download/TLC-Recovery-Desktop.zip) and preserve its directory structure. Keep `tlc_language.py`, `tlc_recovery_gui.py`, `tlc_achievement_recovery.py`, `tlc_trials.py` and `tlc_objective_catalog.py` together in the project root and retain both `desktop/` and `web/src/`. If double-clicking opens an editor, open a terminal in the project root and run the command for your system.

| System | Start the desktop app | Check that Tkinter opens a test window |
|---|---|---|
| Windows | `py -3 tlc_recovery_gui.py` | `py -3 -m tkinter` |
| macOS or Linux | `python3 tlc_recovery_gui.py` | `python3 -m tkinter` |

Use **Source ZIP** to select the original slot ZIP and click **Inspect save**. The **Repairs to replay** tab covers six base achievements and two Ubisoft Connect Core challenges. To try one of the other 23 base achievements, open **Experimental**. For DLC achievements, open **DLC · Mask of Darkness**. Seven of the eleven have experimental methods for compatible saves. In either tab, select **Achievement** and **Method**, then click **Preview**. Confirm that you met the requirements, the award is still locked, you have a backup and you accept the risk. Set **Test ZIP** to a new path on a local drive that supports hard links (such as NTFS) and click **Create test ZIP**. Each experiment runs on its own.

The desktop header uses the same Steam artwork and lettering as the web app. Windows loads the original Steam client icon from `web/src/art/steam-client.ico`. Tk reads the standard and compact banners and the fallback icon from `desktop/art/`. These local PNGs require no font installation, network access or additional Python packages. To rebuild them after changing the source artwork, run `node scripts/desktop-art.mjs` from `web/` with the project dependencies and Playwright Chromium installed.

Some Python distributions package Tkinter separately. The [browser app](../README.md#web-application) needs no Python installation and also offers snapshot comparison and JSON result reports.

## Command line

These optional commands cover the same eight procedures as the desktop **Repairs to replay** tab. Run them in the extracted folder or the repository root with Python 3.11–3.14. On Linux and macOS, use `python3` in place of `py -3`. The two commands are independent. Inspection is read-only.

1. Quit the game, [back up all of `Saves`](../guides/Guide_EN.md#1-find-your-save-and-make-a-backup) and make a ZIP of one complete slot. Substitute its path for `SaveSlot1.zip`.
2. Run `inspect` and check the result against the platform’s award list. A quest marked `Ended` can still have a missing award.
3. For an objective you already earned, run `repair` with the matching ID and a new filename. The example below prepares a copy for **All the Time in the World**. Use `--confirm-earned` only after you’ve checked the requirements.

```powershell
py -3 tlc_achievement_recovery.py inspect SaveSlot1.zip
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crystals_TEST.zip --fix crystals --confirm-earned
```

| Objective | Value after `--fix` |
|---|---|
| All the Time in the World | `crystals` |
| Air Dancer | `air-dancer` |
| Shock Trooper | `shock-trooper` |
| The Maneater | `maneater` |
| Parallel Universe | `parallel-universe` |
| The Silver Claw (Core) | `silver-claw` |
| Mixologist (Core) | `mixologist` |
| An Honorable End | `honorable-end` |

The command line accepts multiple IDs after one `--fix`, for example `--fix air-dancer shock-trooper`. Test An Honorable End by itself because it rolls back the quest and clears the insignias on the copy. For experimental methods, use the browser app or the **Experimental** tab in the current desktop app.

Both Python interfaces require a new output path on a writable local file system supporting hard links, such as NTFS, APFS or ext4. `Save.write` checks the rebuilt archive and the SHA-256 of the original ZIP before publishing the verified copy with `os.link`. Keep both archives private. [Install the test, check the award and restore the original](../guides/Guide_EN.md#4-install-the-test-verify-then-restore).

## Components

Both interfaces use the [Steam achievement titles](https://steamcommunity.com/achievements/2751000) in English, Italian, French, German and Spanish. The file `web/src/steam-titles.json` maps each catalog ID to Steam’s `api_name` and its five display names. The names were matched by API identifier, including the gap in the numeric sequence. Ubisoft Connect Core names stay in English. Changing languages leaves repair IDs, ZIP contents and filenames unchanged.

Both apps read the same instructions in `web/src/locales/shared/`. The remaining desktop labels live in `desktop/locales/`. The desktop app saves the interface language in `TLC-Recovery/language.txt` and the independent title preference (local Steam name, English or both) in `TLC-Recovery/titles.txt` under the user configuration folder (AppData on Windows). If there is no preference, it uses the system language and falls back to English. Steam is never contacted while using the tool.

The Python CLI and desktop Tkinter app share the eight established procedures in `tlc_achievement_recovery.py`. The desktop app also uses `tlc_trials.py` for experimental methods. The static React interface sends user-selected `File` objects and operation parameters to a dedicated TypeScript Web Worker. It receives limited evidence, comparison rows, or a separately generated ZIP `Blob`. The interface uses an in-memory object URL for local downloads and has no backend, account integration, persistent save storage or upload path.

The Vite build bundles React and the native-stream distribution of zip.js 2.27.0 locally. It uses browser GZIP and raw DEFLATE support with zip.js worker creation disabled. The production app starts its save worker from a blob URL so it inherits the document's Content Security Policy. The policy blocks data connections from the page and the worker. Third-party notices ship with the build.

- `web/src/save-archive.ts` reads the container, validates paths and sizes, selects snapshots, and generates a new verified ZIP.
- `web/src/save-json.ts` parses strict JSON with source ranges, preserves large integers and floating-point tokens, and rewrites only targeted records.
- `web/src/recovery.ts` mirrors the Python repair rules. The desktop and browser interfaces require a separate confirmation and an isolated copy for An Honorable End. The CLI still supports combined repairs. The UI identifies objectives by stable repair ID and renders the translated effects, prerequisites and follow-up steps from `web/src/locales/`. The save worker returns structured progress for Analyze. Technical errors and comparison record labels remain in English. The browser persists the interface language and title preference in local storage.
- `web/src/compare.ts` matches meaningful records by persistent identity and returns selected fields and warnings.
- `web/src/objectives.json` is the versioned coverage catalog. `web/src/observations.ts` projects selected quest states and candidate statistics. The Python catalog adapter validates and reports the same data. `web/src/recovery-suggestions.ts` uses the observed records to identify candidate conditions and suggest a first trial from the active snapshot. `web/src/objective-selection.ts` combines active-snapshot results, the player's platform declaration and legacy eligibility to gate the verified repairs. The [catalog contract](DIAGNOSTIC_CATALOG.md) describes the profiles and evidence.
- `web/src/worker-api.ts` connects the operations to the worker. Each analysis parses the selected snapshot once. Diagnostics check the planned edits and target uniqueness without modifying the model shared with observations and trials. Preview and download each start with a fresh model and verify the edited JSON. React renders the results and handles file selection and download.
- `web/src/trials.ts` and `tlc_trials.py` implement experimental methods for 23 base achievements in the browser and the desktop app respectively. Both engines read the sequence IDs, action names, branch boundaries, marker names and optional statistic IDs from `web/src/base-layouts.json`. Each test targets one quest and optionally one candidate statistic. It runs alone and requires its own confirmation. The browser reads the active ZIP again for preview and download. The eight established repair IDs stay separate from the experimental methods.
- Both engines read the DLC allowlist in `web/src/dlc-layouts.json`. They require a single matching quest GUID, exact step IDs, expected marker names and quest flags, and completed prerequisites. DLC trials reopen the root and sequence plus one candidate step. They never reset a boss, inventory, counter or later story branch. See [DLC evidence and limits](DIAGNOSTIC_CATALOG.md#mask-of-darkness).
- `npm run portable` builds `dist/TLC-Recovery.html` at the repository root. The standalone file embeds the script, stylesheet and license notices and pins the inline script and style with CSP hashes. Local file origins can prevent a worker from reading selected files, so `portable-client.ts` runs the same jobs directly in the page. Large files can pause the interface. The hosted build keeps using the worker.

## Archive and save validation

After a desktop inspection, both established repairs and experimental trials check the ZIP against the SHA-256 digest of the inspected bytes. Established repairs can also run without an inspection. In either case, the writer checks the source again before publishing a new file.

Supported input is a single-slot ZIP with stored or deflated regular files and directory entries. The textual value of `lastSavedFolder.txt`, without a BOM or surrounding whitespace, selects the active `Save_<timestamp>` directory. The timestamp may exceed JavaScript's safe integer range and always stays a string. Browser analysis and comparison can select historical snapshots. Repairs always target the active one.

The verified `.AlkSave` layout has a 1,074-byte header, including two little-endian 64-bit lengths, followed by a single GZIP member with zero flags. The decompressed block starts with a 21-byte prefix containing a 32-bit JSON byte length. The reader checks the ZIP member CRC, GZIP integrity and all three lengths. It rejects ambiguous entries, unsafe paths and unsupported forms before generating output. Repair checks every entry in the rebuilt ZIP against the corresponding source content, except for the verified replacement of the active `.AlkSave`.

The browser caps input and output ZIPs at 128 MiB, expanded ZIP data at 256 MiB, the expanded active save at 64 MiB, and the archive at 4,096 entries. The JSON parser also has a nesting limit. ZIP metadata and compression bytes can differ between implementations. The browser checks the text of entry comments after writing, even when it rewrites their encoding. The verified invariants are entry names and order, entry contents outside the active save, the slot pointer, untouched active save text, and the repaired decompressed data. The ZIP file selected by the user is opened read-only.

Untouched JSON text, including integer and float lexemes, is copied from source ranges. Unsafe integers are represented as `bigint`. UTF-8 length is calculated after encoding the new text. The reference Python patch replaces unique compact records in the source's literal UTF-8 or ASCII-escaped form. The TypeScript patch preserves lexical text within those records whenever a value stays the same. Both implementations reparse the patched JSON and require it to match the edited data model before compressing it. The field checks reject missing quest state fields and unexpected spawner components.

Both implementations require a boolean `true` for `m_IsWaveCleared`, numeric values of one for `m_CurrentSpawnCount` and `m_MaxUnitsAlivePossible`, and an empty array of spawned units. They report the same errors for the spawner layouts exercised in the regression suite. On other malformed inputs, TypeScript requires boolean `true` for `m_isSilent`, treats null entity-manager lists as empty, skips entities without `m_objectGUID` when locating a spawner, uses a more limited fold for comparing ZIP paths than Python's Unicode case folding, and limits JSON nesting to 128 levels. Parity is checked against Python on the real and synthetic fixtures.

## Online visit statistics

The GitHub Pages build uses a small local script to request a [GoatCounter counting image](https://www.goatcounter.com/help/pixel) once when the published page becomes visible. The request sends the fixed path `/tlc-achievement-recovery`. It omits cookies, the page query, fragment and referrer. No third-party script runs on the page. The counter has no access to selected files and never records an action in the app.

The browser makes a request to GoatCounter, so the service receives the IP address and standard browser headers. [GoatCounter’s privacy documentation](https://www.goatcounter.com/help/privacy) explains how it groups visits without tracking cookies. Counts can include bots and miss visits from browsers that block the request. The app skips counting in frames, in detected automated browsers and when Do Not Track or Global Privacy Control is enabled.

The production policy permits the configured `/count` endpoint as an image source. Both the page and the save worker retain `connect-src 'none'`. The portable build excludes the counter and permits only embedded images. The desktop app and CLI are independent of this integration.

Only the public hostname belongs in `web/goatcounter.json`. Set `site` to an empty string and rebuild to disable counting. Keep dashboard API tokens out of the web build, repository and CI.

## Semantic comparison

The table splits the record path and field name into two columns. The JSON export retains the full path in both `key` and `field`. When a string changes to or from a number or boolean, both views quote the string so that, for example, `"4"` and `4` remain distinguishable.

The browser’s **Compare** view aligns known progression data by scene identity, entity ID, component type, quest GUID, element save ID, signed statistic hash and item type. It represents absent values and warns if a repeated identifier or fallback name makes pairing ambiguous. It ignores fields outside the allowlist, including cameras, coordinates, screenshots and clocks. The view and local export cap the number of comparable changes and omit the original save payload and snapshot timestamps.

## Building the Windows packages

The [Windows packages workflow](../.github/workflows/windows.yml) runs manually on Windows x64. It builds the app from the checked-out source and reads its version from `web/package.json`. The output names include the version and architecture. The workflow tests installation and removal on a temporary runner and produces an artifact for review. Publishing to Releases is a separate step.

To build locally, use 64-bit Python 3.12 with Tkinter. Extract the [WiX 3.14.1 binaries](https://github.com/wixtoolset/wix3/releases/tag/wix3141rtm) into `build/wix` for the MSI. From the project root in PowerShell, run

```powershell
py -3.12 -m venv .venv
./.venv/Scripts/python.exe -m pip install --only-binary=:all: -r packaging/windows/requirements.txt
./.venv/Scripts/python.exe packaging/windows/build.py --wix build/wix
```

Omit `--wix build/wix` for just the portable EXE. The builder checks the packaged Tk window, languages, artwork and experimental previews against a synthetic save. The MSI installs the same EXE. The workflow checks the installed file against the portable build, resolves the shortcut, repeats the test and checks that uninstall removes both files. The packages are unsigned.

## Build and verification

The offline HTML file uses native GZIP and raw DEFLATE streams. From `web/`, run `npm ci` and `npm run portable` with Node.js 24 to create `dist/TLC-Recovery.html` in the repository root. The browser reads the selected files in memory and downloads a separate ZIP. It never writes to the game directory.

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

The [v0.3.1 loading tests](LOAD_TESTS.md#english) used two saves from one playthrough on Steam for Windows. Of 55 achievement and method combinations that passed file checks, 29 were also loaded in separate game sessions. All 29 achievements were already unlocked.

## GitHub Pages

GitHub Pages hosts [TLC Achievement Recovery](https://maestromephisto.github.io/tlc-achievement-recovery/). Pushes and pull requests run the tests only. The Pages upload and deployment steps require a manual run of the Tests workflow on `main` with `publish_pages` selected and Pages enabled. The site build uses the base path `/tlc-achievement-recovery/`. The standalone [offline file](../offline/TLC-Recovery.html) works independently of Pages. To refresh the checked-in copy after testing, run `node scripts/portable.mjs ../offline/TLC-Recovery.html` from `web/`. Private regression data and backups stay outside the repository and all downloads.
