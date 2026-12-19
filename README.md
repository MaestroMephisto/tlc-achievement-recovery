# TLC Achievement Recovery

Experimental save recovery for already-earned achievements and Ubisoft Connect Core challenges in *Prince of Persia: The Lost Crown*. The tool prepares a disposable copy of a PC save so the game can replay an event or let you perform the final action again.

[English](guides/Guide_EN.md) · [Italiano](guides/Guida_IT.md) · [Deutsch](guides/Guide_DE.md) · [Español](guides/Guide_ES.md) · [Français](guides/Guide_FR.md)

[GitHub Releases](../../releases) · [Changelog](CHANGELOG.md) · [Technical documentation](docs/TECHNICAL.md)

In the original playthrough, manual recovery restored **seven achievements and two Ubisoft Connect Core challenges**. Warrior Within was recovered by using the missing Athra Surge in-game. The other eight procedures are available as repairs. The original Python script's output was compared with the manually successful files. This release's automated tests use synthetic data.

The original playthrough involved cross-device cloud transfers. Their role in the missing awards remains unknown.

## Choose an interface

| Interface | What you can do | What you need |
|---|---|---|
| [Download the desktop GUI](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/download/v0.2.0/tlc-achievement-recovery-desktop-v0.2.0.zip) | Inspect the active save and create a verified test ZIP using the Python reference engine. | Python 3.11–3.14 with Tkinter |
| [Open the browser GUI](https://maestromephisto.github.io/tlc-achievement-recovery/) | Inspect active or historical snapshots, compare saves, and preview repairs before downloading a test ZIP. | A current browser |

Both interfaces process the selected save locally. The [command line](#command-line) is also available.

## Web application

Open [the browser app on GitHub Pages](https://maestromephisto.github.io/tlc-achievement-recovery/).

1. Quit the game, back up your entire `Saves` folder, and make a ZIP of one complete slot.
2. Open **Analyze** to inspect the active or a historical snapshot. Internal progress and platform awards are separate.
3. Use **Compare** to view progression changes between two snapshots or two ZIPs.
4. In **Repair**, choose only objectives you already earned, review the changes, and download a separate test ZIP.
5. Follow the [recovery guide](guides/Guide_EN.md#4-install-the-test-verify-then-restore) to load the test slot, verify the award in-game, and restore the original.

The browser reads your selections locally and a Web Worker processes them in memory. The app does not upload files, log in to any account, or write to the game's save directory. A current browser must support the native GZIP and raw DEFLATE streams. The production preview was tested on Windows in Edge, Playwright Firefox and Playwright WebKit. The same verified PC save layout is supported by Python and TypeScript.

## Graphical interface

Quit the game, back up your `Saves` folder, and ZIP a separate copy of the slot you want to examine. In the extracted desktop package or a checkout, keep `tlc_recovery_gui.py` and `tlc_achievement_recovery.py` in the same folder. Open a terminal there and launch the window with Python 3.11–3.14 and Tkinter.

```powershell
py -3 tlc_recovery_gui.py
```

On Linux or macOS, run `python3 tlc_recovery_gui.py`. To check for Tkinter, use `py -3 -m tkinter` on Windows or `python3 -m tkinter` on Linux or macOS. Some Python distributions package Tkinter separately.

Select your **Source ZIP** and click **Inspect save**. To prepare a test archive, choose the repairs for objectives you already earned, check the confirmation, and click **Create test ZIP**. Read the matching recovery guide for the in-game steps and how to restore the original.

## Command line

1. Quit the game and back up your entire `Saves` folder. ZIP a separate copy of the slot you want to examine, including `lastSavedFolder.txt` and its snapshot folder. Keep the original backup outside your working folder.
2. Download and extract the release ZIP. Use Python 3.11–3.14 in a local working folder. The tool uses the Python standard library.
3. Inspect the slot and compare its recorded progress with your actual platform awards.

   ```powershell
   py -3 tlc_achievement_recovery.py inspect SaveSlot1.zip
   ```

4. For an objective you already earned, choose the matching repair and use a new destination. This example prepares All the Time in the World.

   ```powershell
   py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crystals_TEST.zip --fix crystals --confirm-earned
   ```

5. Follow the [English guide](guides/Guide_EN.md#4-install-the-test-verify-then-restore) or [Italian guide](guides/Guida_IT.md#4-caricare-il-file-modificato-e-ripristinare-quello-originale) to load the test slot, verify the award and restore your original.

On Linux or macOS, use `python3` in place of `py -3`. See the guides for game save locations and the action for each repair.

## Save handling

- Both commands read the ZIP you specify. `repair` writes a separately verified ZIP and refuses an existing output path. Use a writable local folder supporting hard links, such as one on NTFS, APFS or ext4.
- The tool makes no network requests and uses no Steam or Ubisoft credentials. The game and platform clients handle award reporting during your in-game test.
- The accepted input is a single-slot ZIP with stored or deflated entries and a supported `.AlkSave` layout. The tool stops on unsupported layouts or missing prerequisites. Game compatibility is based on one PC playthrough.
- Keep backups and generated test archives private. The output retains the other contents of your input ZIP and can include personal save data.

## Italiano

Strumento sperimentale per recuperare achievement già conseguiti e sfide Core di Ubisoft Connect. Lo script lavora offline su uno ZIP dello slot e produce uno ZIP separato per la prova. Conserva una copia integra di `Saves`, segui la [guida italiana](guides/Guida_IT.md) e ripristina lo slot originale dopo la verifica in gioco. Le modifiche manuali sono state provate in una partita su PC. Il ruolo della sincronizzazione cloud resta da accertare.

Puoi scegliere la [GUI desktop con Python e Tkinter](#graphical-interface) oppure la [GUI web con confronto degli snapshot](#web-application).

## Tests and license

Run the Python suite with `python -m unittest discover -s tests -v`. Inside `web/`, run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:regression`, and `npm run build`. Browser tests exercise the production build. [Local build and browser test instructions](docs/TECHNICAL.md#build-and-verification)

Public CI uses generated synthetic saves. The project was also verified locally against 16 minimal real archives. Those archives are private, and the website and release downloads contain only application files, source and documentation.

The [MIT License](LICENSE) covers the project code and authored documentation. This is an independent community project for *Prince of Persia: The Lost Crown*.
