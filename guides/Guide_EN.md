# Prince of Persia: The Lost Crown — Recover missing achievements without starting over

**English** · [Italiano](Guida_IT.md) · [Deutsch](Guide_DE.md) · [Español](Guide_ES.md) · [Français](Guide_FR.md)

**PC / Steam + Ubisoft Connect | Recovery tested in one playthrough | December 2026**

## What this guide is for

Have you completed an objective in The Lost Crown, but the corresponding Steam achievement or Ubisoft Connect objective is still locked or its counter is stuck at zero? Before starting the game again, check whether your *own* save file already records the required progress.

I started this project after asking ChatGPT for help with achievements that stayed locked in my playthrough. I investigated the save with its help, tested the recovery steps in-game and made the tool available so other players could try the procedures on their own saves.

I played the same Steam copy on a PC and a handheld PC, transferring my save through Ubisoft’s in-game cloud. The game had recorded my progress, but several awards were still locked. I recovered **six achievements and two Ubisoft Connect Core challenges**. For each test I edited a temporary copy of my save, triggered the events in the game and then restored the original.

The role of cross-device cloud transfers remains unknown. This independent recovery method is for objectives you already earned.

I tested the eight procedures in the two tables below in my own game. If another achievement or Core challenge stays locked, start with the [diagnostic steps for other objectives](../docs/INVESTIGATING_OTHER_OBJECTIVES.md).

### Objectives I recovered using edited saves

| Steam / Ubisoft achievement | Successful approach |
|---|---|
| All the Time in the World | Rearm the completed counter at 9,999, then earn Time Crystals again. |
| Air Dancer | Rearm at 29 qualifying kills, then eliminate an enemy in the air. |
| Shock Trooper | Rearm at 19 qualifying kills, then kill an enemy with an opportunity attack. |
| The Maneater | Replay the saved actions after the already-defeated Manticore. |
| Parallel Universe | Replay the saved actions after the already-defeated alternate Sargon. |
| An Honorable End | Temporarily return the completed Lost Warriors quest to the first-warrior stage and defeat one warrior again. |

| Ubisoft Connect Core challenge (not a Steam achievement) | Successful approach |
|---|---|
| The Silver Claw | Restore the defeated giant crab encounter, then win the fight again. |
| Mixologist | Return all three previously purchased potion-efficiency upgrades to the shop and purchase them again. |

**Scope.** The procedures were tested manually in one PC playthrough. The original Python helper's output was compared with the manually successful files. The release includes automated tests on synthetic saves. Compatibility depends on the game version and save layout. If a repair is rejected, leave the original in place.

The read-only catalog includes the 17 Core challenges in the public index. Check each challenge’s progress in Ubisoft Connect. The two procedures above are the ones tested in-game. [Core scope and coverage](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

## 1. Find your save and make a backup

1. Save at a Wak-Wak tree, note the slot number and quit the game completely.
2. On Windows, press **Win + R**, paste the path below and press **Enter**.

   ```text
   shell:Personal\My Games\Prince Of Persia The Lost Crown
   ```

   This starts from your current **Documents** folder, even when it’s in [OneDrive](https://learn.microsoft.com/sharepoint/redirect-known-folders). On my PC, the fixed path `%USERPROFILE%\Documents` missed the game folder. If the shortcut fails, press **Win + R**, enter just `shell:Personal`, then open `My Games` and `Prince Of Persia The Lost Crown`.

3. You will usually see one folder named after your game account ID. It looks like a GUID, with five groups of digits and letters `a` through `f` in the pattern `8-4-4-4-12`. This example uses a made-up ID.

   ```text
   My Games\Prince Of Persia The Lost Crown\
   └── 01234567-89ab-4cde-8f01-23456789abcd
       └── Saves
           ├── SaveSlot1
           ├── SaveSlot2
           └── SaveSlot3
   ```

4. Open the folder with **your ID**, then `Saves`. Each `SaveSlot` folder corresponds to one in-game slot. For example, choose `SaveSlot3` for the third slot. Only local slots appear here. If you see several account IDs, check which one contains the slot updated when you just saved. Keep all folder names unchanged.
5. Copy the **entire `Saves` folder** to a safe place outside both the game folder and OneDrive. Keep this backup untouched.
6. ZIP **only the complete folder for the slot you want to test**. For the first slot, the ZIP should start with `SaveSlot1` and include `lastSavedFolder.txt` and all its `Save_…` subfolders. A single `.AlkSave` file is insufficient.

   ```text
   SaveSlot1/
       lastSavedFolder.txt
       Save_<timestamp>/
           PopSaveGameSlot1Index0.AlkSave
           ...
   ```

On Linux or Steam Deck with Proton, look for the Windows path inside the game’s compatibility prefix (Steam app ID 2751000).

On Windows, use File Explorer’s ZIP compression, PowerShell 7 or 7-Zip. `Compress-Archive` in Windows PowerShell 5.1 can write backslashes in ZIP paths, which this tool rejects.

One slot can contain several `Save_…` folders. The number in `lastSavedFolder.txt` matches the part after `Save_` in the folder the game loads. Modification dates alone can be misleading.

**Cloud precautions:** use only one device during recovery. Do not upload a test save to Ubisoft's in-game cloud or allow another device to replace your backup. If cloud or OneDrive synchronization interferes, temporarily stop that synchronization and keep a separate offline copy of the original. Steam/Ubisoft Connect still need to be online and signed in when you want to check awards.

## 2. Inspect your slot and prepare an offline test

The website is offline. Open [TLC-Recovery.html](../offline/TLC-Recovery.html) on GitHub, click **Download raw file** (↓) and open the downloaded file in your browser. If you already extracted the repository, open `offline/TLC-Recovery.html`. The app processes your ZIP locally.

1. Open one slot ZIP. In **Analyze**, select the Steam base game and find your achievement. Check Steam and choose **Still locked** if you earned it but the award is missing.
2. Select an established repair or one experimental method. In **Repair**, confirm the backup and any risks shown. Choose **Preview repair**, check the changes and click **Download test ZIP**.
3. Follow section 4 to load the copy and restore your original. Other quest events may repeat or loading may fail. Start every new attempt from the original ZIP. **Compare** can inspect two snapshots or two ZIPs.

The browser covers all 29 base achievements when the required records are present. Six ZIP procedures worked in my playthrough. Edits for the other 23 are experimental and only available in the browser. For Warrior Within, try using the missing surge first.

For **Time Served**, replay just the award step first. If it fails, try the variant that includes the following steps too. Both keep the Jailer defeated. After testing, select the outcome and click **Download result report** to share just the objective, method and outcome. Keep your save private.

I haven’t played *Mask of Darkness* yet. I’ll add DLC recovery procedures after I can test them in-game. The catalog lists the DLC achievements for read-only investigation. For the first *Total Recall* observation, use two snapshots of the same slot from immediately before and after collecting one memory fragment.

If you prefer the [desktop interface](../README.md#graphical-interface), open `tlc_recovery_gui.py`, choose your source ZIP and click **Inspect save**. To prepare a test ZIP, select only the repairs you need, confirm you already earned those objectives, and click **Create test ZIP**. The steps below use the command line.

The excellent community [Save Game Completion Analyzer by GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/) is useful for checking completion. Its processing is local; it is not the repair tool described here.

The companion script, `tlc_achievement_recovery.py`, runs offline with Python 3.11–3.14 and the standard library. Save the script beside your ZIP and open a terminal in that folder.

```powershell
py -3 tlc_achievement_recovery.py inspect SaveSlot1.zip
```

On Linux/macOS, substitute `python3` for `py -3`. Inspection is read-only. This example uses synthetic values.

```
Active save: Save_123
Read-only assessment; 'Ended' is an internal state, NOT confirmation of a platform award.
air-dancer           stat=37/30; quest=Ended; condition=Ended; condition count=0
shock-trooper        stat=27/20; quest=Ended; condition=Ended; condition count=0
crystals             stat=10007/10000; quest=Ended; condition=Ended; condition count=0
maneater             quest=Ended
parallel-universe    quest=Ended
honorable-end        quest=Ended
silver-claw          quest=Ended
mixologist           potion efficiency=3/3
Warrior Within: non-ended Athra conditions: Focus Anti Air
```

An internal `Ended` state does **not** prove an award was registered on Steam or Ubisoft. Compare the output with your actual platform achievements/challenges. If you have not legitimately earned an objective, complete it normally instead.

### How to identify a missing Athra Surge

**Warrior Within** requires using all ten base-game Athra Surges. In my save, only `Focus Anti Air` was still open. It corresponds to **Shahbaz’ Spirit**, which I had probably never used. I equipped it at a Wak-Wak tree and used it in the game. The achievement unlocked on my original save without any edits.

Try the surges still marked as pending on your original save. If you’re unsure which ones are missing, use all ten in turn.

## 3. Generate a temporary test save

Use the helper only if the corresponding internal progress is already completed. Do not use it as an achievement unlocker for unearned progress.

Example for All the Time in the World:

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crystals_TEST.zip --fix crystals --confirm-earned
```

The program requires a new output filename in a writable local folder supporting hard links, such as a folder on NTFS, APFS or ext4. It opens the input read-only. It stops if the expected record is missing, the counter is below the target, the enemy encounter has not been completed, or the save format does not match the tested layout. Keep both archives private because they contain your game data.

**Always start from a clean backup** (or a new clean backup after normal gameplay). Do not combine unrelated experimental changes unless you intend to test them together. The following commands show independent examples: replace the source filename as necessary and use a unique output filename.

### A. Counter-based achievements

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Air_TEST.zip --fix air-dancer --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Shock_TEST.zip --fix shock-trooper --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crystals_TEST.zip --fix crystals --confirm-earned
```

Install the test ZIP using section 4, then perform one qualifying action:

- **Air Dancer:** launch a weak enemy into the air and finish it with an aerial combo. Repeat a few times if needed; not every airborne interaction counts.
- **Shock Trooper:** kill an enemy with a successful opportunity attack (parry its yellow-flashing attack and ensure the counterattack kills it).
- **All the Time in the World:** earn at least one Time Crystal. The trigger may process after picking up more crystals.

You can also combine Air Dancer and Shock Trooper with `--fix air-dancer shock-trooper`. That combination worked in my playthrough.

Changing the visible game statistic alone did not work. The separate hidden quest condition has its own `m_currentCount`. I had to reset the condition, sequence, and award actions together and set that count to one below the threshold.

### B. The Maneater and Parallel Universe

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Bosses_TEST.zip --fix maneater parallel-universe --confirm-earned
```

Load the modified copy and allow the game to finish loading. These two awards were granted again without having to resurrect or fight either boss. The helper keeps the death check as completed and reopens the subsequent saved actions.

### C. The Silver Claw (Ubisoft Core challenge)

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crab_TEST.zip --fix silver-claw --confirm-earned
```

Load the test save, travel to **the Catacombs fast travel point in the Depths**, head right and then up into the short corridor leading to the giant crab. Break its armored claw using an Athra Surge and defeat it.

In my case, replaying the completed quest actions alone did not unlock the Core challenge. Restoring the saved one-enemy wave spawner and winning the fight again did.

Location guide: [The Silver Claw — Game of Guides](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### D. Mixologist (Ubisoft Core challenge)

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Potions_TEST.zip --fix mixologist --confirm-earned
```

This repair is only for a save where potion efficiency is already fully upgraded. It temporarily rolls **efficiency** (not potion quantity) back to zero, restores the three upgrades in the Mage's stock, and refunds the 1,950 Time Crystals and one Xerxes coin paid for them.

Go to the Mage in the Haven and purchase the three efficiency upgrades again. My challenge stayed at 2/3 when I repeated only the last upgrade. Buying all three again worked. No permanent currency should be gained by restoring your original afterward.

### E. An Honorable End — advanced, disposable test only

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip LostWarrior_TEST.zip --fix honorable-end --confirm-earned
```

**Important:** this particular repair is intentionally limited to saves where all eight Lost Warriors and the general were already defeated and their insignias are recorded. It temporarily rolls back the side quest and clears those nine combat insignias from the test copy. Do not continue the story on this test save.

1. Load it and see whether the missing award is triggered.
2. If not, defeat **one** of the restored warriors: the one in the Depths or the one in the Tower of Silence.
3. I unlocked the achievement by defeating the warrior in the **Tower of Silence**.
4. Once the achievement unlocks, restore your original save.

When I first respawned and defeated both warriors, I received duplicate insignias and the achievement stayed locked. Rolling back the quest to before its first-warrior checks and clearing the accumulated insignias finally worked. The exact internal criterion is not proven, so this procedure remains experimental.

For locations, see [All Lost Warrior Locations — PowerPyx](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Install the test, verify, then restore

1. With the game fully closed, extract the generated ZIP to a temporary directory.
2. Rename or move your current local slot folder somewhere safe. Copy the complete test `SaveSlotN` folder into the correct `Saves` directory. Do not create a nested `SaveSlot1/SaveSlot1` folder.
3. Start the game with Steam and Ubisoft Connect signed in. Load the slot, and perform the action specified for that repair.
4. Check the actual platform achievement or Core challenge. For a Steam achievement, verify it in both Steam and Ubisoft Connect if you use both. Core challenges are Ubisoft-specific.
5. Exit the game completely. Remove the test slot and restore the original backed-up slot folder. Only after verifying the original loads correctly should you resume ordinary play and cloud transfers.

If the title does not load or the objective remains locked, restore your original immediately. Save edits are version-dependent, and there is no guarantee every account or progression state will behave as mine did.

## 5. Technical details for anyone investigating the bug

The investigation guide follows one example from the save data to the test result and explains how to add a diagnostic. [What I learned from my save](../docs/SAVE_INVESTIGATION.md)

The active `.AlkSave` in the tested format contains a 1,074-byte outer header followed by a gzip stream. Decompression yields a 21-byte prefix followed by JSON. The little-endian lengths at offsets 1,058/1,066 (64-bit) and 17 (32-bit inside the decompressed data) must be updated after editing. The gzip CRC/length trailer is recalculated by compression.

I verified the following internal values in my save.

| Objective | Internal quest | Statistic hash |
|---|---|---:|
| Air Dancer | `!AirDancer_KillNMEInTheAir` | 871282877 |
| Shock Trooper | `!Fearless_DoOpportunityAttacks` | -1031447560 |
| Crystals | `!SpoilOfWar_EarnCrystals` | 459411207 |
| Warrior Within | `!Silent Quest : Achievmeent WarriorWithin` | — |
| Manticore | `!MANTICORE MANAGEMENT` | — |
| Alternate Sargon | `!QUEST1002_Silent_Achievement_CorruptedSargon` | — |

The relevant statistics live in the GameManager's GameStats frame. Quest elements are stored in `m_questElementsFlatList`. For the counter repairs, the save ID 1 condition uses `m_currentCount`; the outer quest object's `DataNotLoaded` field is normally left alone. Completing the event again is what allowed the game to report the award.

For boss action replay, the already-ended death condition is preserved. The next action is made pending (`DataNotLoaded`), its parent sequence is reopened, and any subsequent actions are marked unavailable until executed. For the Core crab challenge, the wave spawner has to be restored. For Mixologist, the vendor inventory and player progression must agree. For An Honorable End, the relevant mission stage matters as well as the actual kill.

The helper performs narrow record substitutions and checks that the reconstructed JSON matches the intended changes. Before publishing the output under its new filename, it verifies the archive, checks that only the active `.AlkSave` changed and confirms that the input file's SHA-256 is unchanged. Verify the award and the restored slot in-game.

## References and credit

- [GMP / PoPRuns: Save Game Completion Analyzer](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) and [its source code](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer)
- [PCGamingWiki: PC save paths and Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown)
- [Ubisoft Help: missing or corrupted saved games on Steam](https://www.ubisoft.com/en-us/help/article/000109503) — this is official save guidance, not confirmation of the achievement bug.
- [Potion vendor prices](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/)
- [Ubisoft Core challenge list](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/)

The repair procedure was developed by observing a real save through repeated recovery attempts and checking the resulting awards in-game. It is an independent community workaround, not supported by Ubisoft or Valve. No personal saves are distributed with it.
