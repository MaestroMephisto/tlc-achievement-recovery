# Changelog

## v0.3.1

- The desktop app asks you to inspect the ZIP again if it has changed since inspection. **An Honorable End** now requires its own test copy and a separate confirmation in both interfaces. All five guides explain the rollback.
- The browser parses each snapshot once during analysis. **Compare** separates the record path from the field name and makes changes between text, numbers and booleans visible in the table and JSON report.
- Both engines share the base-game quest layouts for experimental trials. Added checks for invalid item amounts, missing boss actions and ambiguous repair targets.
- On Steam for Windows, [one test copy for each of the 29 base-game achievements](docs/LOAD_TESTS.md#english) loaded and responded to the attack command. Seven came from the initial tests and 22 from follow-up tests. The desktop and browser engines produced identical JSON for 55 combinations of achievements and methods, including 26 checked only on files.
- Separately, both Core challenge copies and one experimental DLC copy for **The Dead Die Twice** loaded and responded to input. **Mixologist** showed the expected 1,950 extra crystals. None of these loading tests verified a new unlock.

## v0.3.0

- Added a versioned portable EXE and per-user MSI for Windows x64. Both include Python and Tkinter.
- Open `TLC-Recovery.html` in a browser to work offline, or extract `TLC-Recovery-Desktop.zip` and run the Python app with Tkinter. Both work locally.
- Added the game artwork and responsive header to both interfaces. The bilingual README and all five player guides now show sample saves in the app.

- Clarified slot backups, cloud syncing and restoration in the guides and both apps. Updated terminology across the five languages.
- Added the desktop Mask of Darkness tab and isolated DLC trials in both apps. The eleven entries include seven with candidate edits. No DLC unlock has been verified in game.

- Localized the desktop interface and in-game instructions in five languages. The desktop and web apps can show local Steam titles, English titles or both without changing the interface language. Ubisoft Connect Core names stay in English.

- Added the **Experimental** tab to the desktop app. Inspect a ZIP, choose a compatible method for one of the other 23 base achievements, review the changes and create a separate test copy. The desktop app checks the original and the preview again before writing. The CLI still covers the eight established procedures.
- Added English, Italian, French, German and Spanish to the web interface, with a language preference stored in the browser.
- Added a context-specific in-game checklist in the web repair workflow, including installation and restoration steps after preview. The desktop report lists the matching steps after creating a test ZIP.
- The Analyze view recommends normal gameplay first for Warrior Within and identifies Shahbaz' Spirit when the save records the corresponding pending condition.
- Counted six base achievements and two Core challenges recovered with save edits. Warrior Within unlocked through normal play. Its ZIP options remain experimental.
- Updated all five guides with Windows and OneDrive instructions, a fictional account ID and examples of the save slots to back up and ZIP.

- Added a diagnostic catalog with 29 base-game Steam achievements and all 17 Ubisoft Connect Core challenges in the public index. Core requirements appear in all five browser languages. Historical successes and failures are recorded by objective. Analyze shows selected quest observations separately from platform outcomes. The source checkout includes a Python catalog validator and report.

- Documented the tested save format and the recovery investigation in English, with a worked counter example, a timeline of successful and failed attempts, and a contributor workflow.

- Open the active snapshot automatically and select individual verified repairs in Analyze after checking the corresponding platform award. Show progress for the 11 Mask of Darkness achievements.
- Allow isolated, unverified test ZIPs for the 23 Steam base achievements outside the six established ZIP procedures. Show the planned changes, offer alternative methods when the records match, and export a minimal result report.
- Include the [portable browser app](offline/TLC-Recovery.html) in the repository. Players can use it offline. Site deployment now requires a separate manual action.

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
