# TLC Achievement Recovery

Experimental save recovery for already-earned achievements and Ubisoft Connect Core challenges in *Prince of Persia: The Lost Crown*. The tool prepares a disposable copy of a PC save so the game can replay an event or let you perform the final action again.

[English](guides/Guide_EN.md) · [Italiano](guides/Guida_IT.md) · [Deutsch](guides/Guide_DE.md) · [Español](guides/Guide_ES.md) · [Français](guides/Guide_FR.md)

**[Get the offline app](offline/TLC-Recovery.html)** · [GitHub Releases](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases) · [Changelog](CHANGELOG.md) · [Technical documentation](docs/TECHNICAL.md) · [Objective catalog](docs/DIAGNOSTIC_CATALOG.md)

The website is offline. On the [HTML file page](offline/TLC-Recovery.html), click **Download raw file** (↓), then open the downloaded file in your browser. You can also [download the repository ZIP](https://github.com/MaestroMephisto/tlc-achievement-recovery/archive/refs/heads/main.zip), extract it and open `offline/TLC-Recovery.html`. Neither option requires installing software.

I started the project after asking ChatGPT for help with achievements that stayed locked in my game. I investigated the save with its help, tested the steps in-game and published the tool so other players could try them with their own saves.

I recovered **six achievements and two Ubisoft Connect Core challenges** using temporary, edited copies of my save. I unlocked Warrior Within during normal play by using an Athra Surge on my original save. The eight recovery procedures are available in the tool. The original Python script’s output was compared with the manually edited files that worked in-game. Automated tests use synthetic data.

I transferred my save between devices using the in-game cloud. I don’t know whether those transfers contributed to the missing awards.

The browser version in this checkout can generate test ZIPs for **all 29 base-game Steam achievements** when the active save contains the relevant records. Six have a previously successful ZIP procedure. The other 23 have experimental edits, including two alternatives for Warrior Within if normal play fails. The 11 *Mask of Darkness* achievements remain read-only. Of the 17 Ubisoft Connect Core challenges, The Silver Claw and Mixologist have tested repairs. [Methods and limitations](docs/DIAGNOSTIC_CATALOG.md)

The investigation guides explain what the save records, why some attempts failed, and how to add a diagnostic. [Technical investigation in English](docs/SAVE_INVESTIGATION.md) · [Indagine tecnica in italiano](docs/INDAGINE_SALVATAGGI.md)

## Choose an interface

| Interface | What you can do | What you need |
|---|---|---|
| [Download the desktop GUI](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/download/v0.2.0/tlc-achievement-recovery-desktop-v0.2.0.zip) | Inspect the active save and create a verified test ZIP using the Python reference engine. | Python 3.11–3.14 with Tkinter |
| [Offline browser app](offline/TLC-Recovery.html) | Inspect snapshots, compare saves and generate test ZIPs, including experimental methods for the base game. | A current browser |

Both interfaces process the selected save locally. The [command line](#command-line) is also available.

## Web application

Open `offline/TLC-Recovery.html` in a current browser. You can give another player just this file. The language menu offers English, Italian, French, German and Spanish. The experimental methods are available in the browser app. The desktop and command-line versions keep the eight established procedures.

1. Quit the game, [find your save](guides/Guide_EN.md#1-find-your-save-and-make-a-backup), back up your entire `Saves` folder and ZIP one complete slot.
2. Open the ZIP. **Analyze** reads the active snapshot and shows saved progress for each supported objective, alongside research observations where available. Use the group filter to browse Steam base, DLC and Ubisoft Core.
3. Check each award on its platform and mark it **Still locked** in Analyze. Select an established repair or choose one experimental method. If an event remains open, try completing it normally first. Missing or ambiguous records can prevent an edit.
4. Review the selected objectives in **Repair**. The app shows the next in-game action for each repair.
5. Preview the changes, download a separate test ZIP, then follow the on-screen steps to load the test slot, verify the award and restore the original. The [full guide](guides/Guide_EN.md#4-install-the-test-verify-then-restore) has more details.
6. If needed, choose another method from the **original ZIP**. An experiment may repeat other quest events or fail to load. After a trial you can download a small JSON result and [report what happened](docs/INVESTIGATING_OTHER_OBJECTIVES.md). Keep your saves private.

The browser processes the files locally in memory. The app does not upload files, log in to any account, or write to the game's save directory. A current browser must support the native GZIP and raw DEFLATE streams. The offline app was tested on Windows in Edge, Playwright Firefox and Playwright WebKit. To build it from source, run `npm ci` and `npm run portable` in `web/` with Node.js 24. The output is `dist/TLC-Recovery.html` in the repository root.

## Graphical interface

Quit the game, back up your `Saves` folder, and ZIP a separate copy of the slot you want to examine. In the extracted desktop package or a checkout, keep `tlc_recovery_gui.py` and `tlc_achievement_recovery.py` in the same folder. Open a terminal there and launch the window with Python 3.11–3.14 and Tkinter.

```powershell
py -3 tlc_recovery_gui.py
```

On Linux or macOS, run `python3 tlc_recovery_gui.py`. To check for Tkinter, use `py -3 -m tkinter` on Windows or `python3 -m tkinter` on Linux or macOS. Some Python distributions package Tkinter separately.

Select your **Source ZIP** and click **Inspect save**. To prepare a test archive, choose the repairs for objectives you already earned, check the confirmation, and click **Create test ZIP**. The report lists the in-game steps for the selected repairs and explains how to restore the original.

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

Strumento sperimentale per recuperare achievement già conseguiti e sfide Core di Ubisoft Connect. Lo script lavora offline su uno ZIP dello slot e produce uno ZIP separato per la prova. Segui la [guida italiana per trovare il salvataggio anche con OneDrive](guides/Guida_IT.md#1-trovare-il-salvataggio-e-fare-il-backup), conserva una copia integra di `Saves` e ripristina lo slot originale dopo la prova in gioco. Nella mia partita su PC ho recuperato **sei achievement e due sfide Core**. Il ruolo della sincronizzazione cloud resta da accertare.

Il sito è offline. Apri [TLC-Recovery.html](offline/TLC-Recovery.html) su GitHub e premi **Download raw file** (↓). Apri il file scaricato nel browser, scegli lo ZIP del tuo slot e segna l’obiettivo come **Ancora bloccato**. Se il salvataggio contiene i dati necessari, puoi provare tutti e 29 gli achievement Steam base. Per 6 obiettivi c’è una procedura già riuscita con lo ZIP. Per gli altri 23 ci sono modifiche sperimentali, comprese due alternative per Spirito guerriero se l’uso normale dell’Onda non basta. [Come provare e riferire l’esito](guides/Guida_IT.md#altri-obiettivi-bloccati)

Puoi scegliere la [GUI desktop con Python e Tkinter](#graphical-interface) oppure la [GUI web con confronto degli snapshot](#web-application).

## Tests and license

Run the Python suite with `python -m unittest discover -s tests -v`. Inside `web/`, run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:regression`, and `npm run build`. Browser tests exercise the production build. [Local build and browser test instructions](docs/TECHNICAL.md#build-and-verification)

Public CI uses generated synthetic saves. The project was also verified locally against 16 minimal real archives. Those archives are private, and the website and release downloads contain only application files, source and documentation.

The [MIT License](LICENSE) covers the project code and authored documentation. This is an independent community project for *Prince of Persia: The Lost Crown*.
