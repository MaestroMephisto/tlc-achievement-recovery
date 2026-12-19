# TLC Achievement Recovery

Experimental save recovery for already-earned achievements and Ubisoft Connect Core challenges in *Prince of Persia: The Lost Crown*. The tool prepares a disposable copy of a PC save so the game can replay an event or let you perform the final action again.

[English recovery guide](Guide_EN.md) · [Guida italiana](Guida_IT.md) · [GitHub Releases](../../releases) · [Changelog](CHANGELOG.md)

In the original playthrough, manual recovery restored **seven achievements and two Ubisoft Connect Core challenges**. Warrior Within was recovered by using the missing Athra Surge in-game. The other eight procedures are available as repairs. The original Python script's output was compared with the manually successful files. This release's automated tests use synthetic data.

The original playthrough involved cross-device cloud transfers. Their role in the missing awards remains unknown.

## Quick start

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

5. Follow the [English guide](Guide_EN.md#4-install-the-test-verify-then-restore) or [Italian guide](Guida_IT.md#4-caricare-il-file-modificato-e-ripristinare-quello-originale) to load the test slot, verify the award and restore your original.

On Linux or macOS, use `python3` in place of `py -3`. See the guides for game save locations and the action for each repair.

## Save handling

- Both commands read the ZIP you specify. `repair` writes a separately verified ZIP and refuses an existing output path. Use a writable local folder supporting hard links, such as one on NTFS, APFS or ext4.
- The tool makes no network requests and uses no Steam or Ubisoft credentials. The game and platform clients handle award reporting during your in-game test.
- The accepted input is a single-slot ZIP with stored or deflated entries and a supported `.AlkSave` layout. The tool stops on unsupported layouts or missing prerequisites. Game compatibility is based on one PC playthrough.
- Keep backups and generated test archives private. The output retains the other contents of your input ZIP and can include personal save data.

## Italiano

Strumento sperimentale per recuperare achievement già conseguiti e sfide Core di Ubisoft Connect. Lo script lavora offline su uno ZIP dello slot e produce uno ZIP separato per la prova. Conserva una copia integra di `Saves`, segui la [guida italiana](Guida_IT.md) e ripristina lo slot originale dopo la verifica in gioco. Le modifiche manuali sono state provate in una partita su PC. Il ruolo della sincronizzazione cloud resta da accertare.

## Tests and license

Run the synthetic suite with `python -m unittest discover -s tests -v`. GitHub Actions runs it on Windows, Linux and macOS.

Released under the [MIT License](LICENSE). Independent community project for *Prince of Persia: The Lost Crown*.
