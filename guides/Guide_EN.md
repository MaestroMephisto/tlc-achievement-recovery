# Achievement Recovery Tool for Steam and Ubisoft Connect (PC)

**English** · [Italiano](Guida_IT.md) · [Deutsch](Guide_DE.md) · [Español](Guide_ES.md) · [Français](Guide_FR.md)

*Prince of Persia: The Lost Crown* · Recovery tested in one playthrough · December 2026

## How this started

I’d already beaten the Manticore and the alternate Sargon. When I went through my missing achievements, both bosses were on the list. I checked the rest of my objectives on Steam and Ubisoft Connect. Several were still locked, some with counters stuck at zero.

I searched online to see if anyone else had run into this. I found plenty of [reports from other players](../docs/INVESTIGATING_OTHER_OBJECTIVES.md) and several tools for examining saves. What I wanted was a way to trigger the missed event again in my own playthrough without starting over. None of the tools I found could do that.

That’s when I asked ChatGPT to help me work out what the game had recorded. Both boss defeats were still in my save. I edited a copy to see if the game would replay the actions after each fight. Both achievements unlocked when I loaded that copy. I didn’t have to fight either boss again.

Other objectives took another action or a fresh fight. In total I recovered **six achievements and two Ubisoft Connect Core challenges**. I restored my original save after testing and published the tool and its source so other players could try it on their own saves.

I played on a PC and a handheld PC, transferring my save through Ubisoft’s in-game cloud. I don’t know whether those transfers contributed to the problem.

Use these procedures only for objectives whose requirements you already met. I tested the eight procedures in the tables below in my own game. For other cases, see [how to investigate a missing award](../docs/INVESTIGATING_OTHER_OBJECTIVES.md).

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

**Loading test.** On Steam for Windows, [all 29 base-game test copies](../docs/LOAD_TESTS.md#english) loaded and Sargon responded to the attack command each time. Each copy tested one method for an achievement that was already unlocked. That test measured loading only.

**Scope.** I tested these procedures in one PC playthrough. Compatibility depends on the game version and save layout. If a repair is rejected, leave the original in place.

The catalog lists all 17 Core challenges in the public index. Check each challenge in Ubisoft Connect. [Core scope and coverage](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

For **Warrior Within**, try the Athra Surges on your original save first. You can use all ten in turn or [check which ones you missed](#how-to-identify-a-missing-athra-surge).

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

Use one device during the test. Keep Steam and Ubisoft Connect signed in to check the award. Do not upload the test slot to Ubisoft’s in-game cloud.

## 2. Inspect your slot and prepare a test

Open [TLC Achievement Recovery](https://maestromephisto.github.io/tlc-achievement-recovery/) in your browser. The app processes the ZIP locally and your save stays on your device.

To work offline, download **TLC-Recovery.html** from **Assets** on the [latest release page](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) and open the file in your browser.

1. Open a single-slot ZIP. In **Analyze**, use **Show objectives** to choose **Steam base game**, **Mask of Darkness (Steam DLC)** or **Ubisoft Connect Core**. Check the award on its platform. Choose **Still locked** on the card only if you met the requirements and the award is missing.
2. For a procedure in the tables, tick **Select for repair** and click **Review selected repairs**. If the box is disabled, check the card’s requirements and clear conflicting selections. For an experimental test, choose one method on the card and click **Repair**.

   For **An Honorable End**, select this achievement on its own. In **Repair**, confirm separately that the test copy will roll back the quest and remove all nine insignias.

3. In **Repair**, confirm the backup and any risks shown. Click **Preview repair**, open **Technical details** to review the changes and click **Download test ZIP**.
4. Follow [section 4](#4-install-the-test-verify-then-restore) to load the copy and restore your original. Other quest events may repeat or loading may fail. Start every new attempt from the original ZIP. **Compare** can inspect two snapshots or two ZIPs.

<details>
<summary>Browser screenshot · Air Dancer</summary>

The sample save shows **37/30**. Choose **Still locked** only if you’ve checked the platform and the achievement is still missing.

[![Air Dancer selected for repair after checking the platform](screenshots/analyze-en.png)](screenshots/analyze-en.png)

</details>

Both the browser and desktop apps cover all 29 base achievements when the required records are present. Six ZIP procedures worked in my playthrough. The other 23 have experimental options.

[One player reported two Steam unlocks](../docs/DIAGNOSTIC_CATALOG.md#community-reports) using only `replay` in the web app. **Time Served** unlocked after finishing the game and **Natural Resources** unlocked on load with all ingots already collected.

For **Time Served**, replay just the award step first. If it fails, try the variant that includes the following steps too. Both keep the Jailer defeated. In the browser, select the outcome after testing and click **Download result report** to share just the objective, method and outcome. Keep your save private.

For all 11 *Mask of Darkness* achievements, open **DLC · Mask of Darkness** on desktop after inspecting the ZIP, or choose the DLC in **Analyze** in the browser. Seven achievements have experimental tests when the required completed sequence is present. The other four are for investigation only. I haven’t confirmed any DLC achievement unlocks using these methods.

All my saves already record Uvishka’s defeat and the end of **A Snake in the Grass**. I have no earlier save to compare, so I can’t tell which step, if either, grants the award. If **The Dead Die Twice** is still locked for you, try the unnamed step after the fight (#12) or the one at quest end (#16). Preview one method at a time, start from your original ZIP and restore your slot after each test.

### Using the desktop app

On Windows x64, choose the portable **EXE** or the **MSI** installer from the [latest release](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest). Both include Python and Tkinter. Neither package is digitally signed, so Windows may show an unknown publisher warning.

If you prefer Python or use macOS or Linux, follow the ZIP instructions below.

Download [TLC-Recovery-Desktop.zip](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest/download/TLC-Recovery-Desktop.zip) and extract it with its folder structure intact. [Desktop setup](../README.md#graphical-interface)

The desktop app starts in your system language if supported. In a non-English interface, use **Achievement names** to display the local Steam title, the English title or both. This helps if Ubisoft Connect shows English names. In the desktop app look under the language selector. In the browser look next to the category filter after opening a ZIP. Core challenge names stay in English.

1. Choose your original slot archive under **Source ZIP** and click **Inspect save**. Check the award on its platform.
2. For the six achievements and two Core challenges in the tables, select the objective under **Repairs to replay**. Select **An Honorable End** on its own and confirm separately that the test copy can roll back the quest and remove all nine insignias.
3. For the other 23 base achievements, open **Experimental**. For DLC achievements, open **DLC · Mask of Darkness**. In either tab, choose an **Achievement** and one **Method**. Click **Preview** and check the changes. Available methods depend on the records in your slot.
4. Check that **Test ZIP** points to a new file on a local drive that supports hard links, such as NTFS on Windows. Confirm you met the requirements, the award is still locked and you have an untouched backup. For an experiment, also acknowledge the risk and agree to restore your backup. Click **Create test ZIP** and follow the instructions in **Report**.

<details>
<summary>Desktop screenshot · Air Dancer</summary>

[![Air Dancer selected under Repairs to replay, with the analysis report below](screenshots/desktop-en.png)](screenshots/desktop-en.png)

</details>

Use the browser to compare snapshots or download the JSON result report.

### Reading the results

The community [Save Game Completion Analyzer by GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/) can help you check overall completion. For achievements, compare the local records with the platform’s list.

An internal `Ended` state does **not** prove an award was registered on Steam or Ubisoft. Compare the output with your actual platform achievements/challenges. If you have not legitimately earned an objective, complete it normally instead.

### How to identify a missing Athra Surge

**Warrior Within** requires using all ten base-game Athra Surges. In my save, only `Focus Anti Air` was still open. It corresponds to **Shahbaz’ Spirit**, which I had probably never used. I equipped it at a Wak-Wak tree and used it in the game. The achievement unlocked on my original save without any edits.

Open your [slot ZIP](#1-find-your-save-and-make-a-backup) in the browser. In **Analyze**, look for **Unrecorded Athra Surges** on the **Warrior Within** card. Some names start with `Focus`. Use the listed surges on your original save.

- If you just used a surge and the achievement is still locked, save and quit the game. Make a fresh backup of the entire `Saves` folder outside the game folder and OneDrive. Keep the previous backup too. Create and analyze a **ZIP of the updated slot only**.
- If the app can’t read your progress, analyze another backup.
- If there are no pending conditions and the achievement is still locked after you’ve used all ten surges, make sure the active snapshot is selected. On the achievement card, set **Platform award** to **Still locked** to see whether an [experimental test on a copy](#2-inspect-your-slot-and-prepare-a-test) is available.

## 3. What to do in the game

These are the actions I took on test copies for objectives whose requirements I’d already met. If you still need to prepare a copy, see [section 2](#2-inspect-your-slot-and-prepare-a-test). [Section 4](#4-install-the-test-verify-then-restore) explains how to load it and restore your original. To retry a test on the same save, start from the original ZIP. Keep both archives private.

### A. Counter-based achievements

- **Air Dancer:** launch a weak enemy into the air and finish it with an aerial combo. Repeat a few times if needed; not every airborne interaction counts.
- **Shock Trooper:** kill an enemy with a successful opportunity attack (parry its yellow-flashing attack and ensure the counterattack kills it).
- **All the Time in the World:** earn at least one Time Crystal. The trigger may process after picking up more crystals.

If both achievements are missing, you can select Air Dancer and Shock Trooper together. I recovered both in the same test.

Changing the visible game statistic alone did not work. The separate hidden quest condition has its own `m_currentCount`. I had to reset the condition, sequence, and award actions together and set that count to one below the threshold.

### B. The Maneater and Parallel Universe

Load the test save and wait for loading to finish. Both achievements unlocked for me without another fight. The repair preserves the recorded boss defeat and reopens the actions that followed it.

### C. The Silver Claw (Ubisoft Core challenge)

Load the test save, travel to **the Catacombs fast travel point in the Depths**, head right and then up into the short corridor leading to the giant crab. Break its armored claw using an Athra Surge and defeat it.

In my case, replaying the completed quest actions alone did not unlock the Core challenge. Restoring the saved one-enemy wave spawner and winning the fight again did.

Location guide: [The Silver Claw — Game of Guides](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### D. Mixologist (Ubisoft Core challenge)

This repair is only for a save where potion efficiency is already fully upgraded. It temporarily rolls **efficiency** (not potion quantity) back to zero, restores the three upgrades in the Mage's stock, and refunds the 1,950 Time Crystals and one Xerxes coin paid for them.

Go to the Mage in the Haven and purchase the three efficiency upgrades again. My challenge stayed at 2/3 when I repeated only the last upgrade. Buying all three again worked. No permanent currency should be gained by restoring your original afterward.

### E. An Honorable End — advanced, disposable test only

**Test this repair on its own.** Use it only if all eight Lost Warriors and the general were already defeated and their insignias are recorded. It temporarily rolls back the side quest and clears those nine combat insignias from the test copy. Do not continue the story on this test save.

1. Load it and see whether the missing award is triggered.
2. If not, defeat **one** of the restored warriors: the one in the Depths or the one in the Tower of Silence.
3. I unlocked the achievement by defeating the warrior in the **Tower of Silence**.
4. Restore your original save after checking the result, even if the achievement stays locked.

When I first respawned and defeated both warriors, I received duplicate insignias and the achievement stayed locked. Rolling back the quest to before its first-warrior checks and clearing the accumulated insignias finally worked. I still don’t know which change was decisive. On desktop, select this procedure under **Repairs to replay**.

For locations, see [All Lost Warrior Locations — PowerPyx](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Install the test, verify, then restore

1. With the game fully closed, extract the generated ZIP to a temporary directory.
2. Move your current slot folder out of `Saves` to a safe place outside OneDrive. Copy the complete test `SaveSlotN` folder into the correct `Saves` directory. Do not create a nested `SaveSlot1/SaveSlot1` folder.
3. Start the game and load the test slot. If it fails to load, go straight to step 5. Follow the instructions in **Repair preview** in the browser or **Report** in the desktop app. For more detail on the cases I tested, see [section 3](#3-what-to-do-in-the-game).
4. Check the actual platform achievement or Core challenge. For a Steam achievement, verify it in both Steam and Ubisoft Connect if you use both. Core challenges are Ubisoft-specific.
5. Whatever the result, quit the game completely. Move the test slot folder out of `Saves` before putting the original folder back. **Never merge the two folders.** Check that `lastSavedFolder.txt` matches the file for the same slot in the backup you made just before the test. Make sure the original slot loads before resuming normal play or cloud transfers.

Progress made on the test copy will be lost when you restore the original. Achievements already registered by the platform should stay unlocked. Results may vary with the game version and your progress.

You can [report the outcome](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml) even if the award stayed locked, or [ask a question](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/q-a). Keep save files, full comparisons and account IDs private.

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

The `GameStatsDataFrame` in `GameManager` holds the global statistics. For counter repairs, the condition with `m_saveID` 1 also has its own `m_currentCount` in `m_questElementsFlatList`. The containing quest’s `m_currentState` can read `DataNotLoaded` even after completion. Check the root element (ID 0) and its individual steps. [Why the first counter edit failed](../docs/SAVE_INVESTIGATION.md#crystals)

For boss action replay, the already-ended death condition is preserved. The next action is made pending (`DataNotLoaded`), its parent sequence is reopened, and any subsequent actions are marked unavailable until executed. For the Core crab challenge, the wave spawner has to be restored. For Mixologist, the vendor inventory and player progression must agree. For An Honorable End, the relevant mission stage matters as well as the actual kill.

Both versions reparse the edited JSON and verify that only the active `.AlkSave` content changed in the ZIP. The desktop app also checks that the original ZIP’s SHA-256 hash is unchanged. Check the award and the restored slot in-game. To contribute, see the [code map](../docs/SAVE_INVESTIGATION.md#code) and [how to compare saves around one action](../docs/SAVE_INVESTIGATION.md#extend).

## References and credit

- [GMP / PoPRuns: Save Game Completion Analyzer](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) and [its source code](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer)
- [PCGamingWiki: PC save paths and Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown)
- [Ubisoft Help: missing or corrupted saved games on Steam](https://www.ubisoft.com/en-us/help/article/000109503) — this is official save guidance, not confirmation of the achievement bug.
- [Potion vendor prices](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/)
- [Ubisoft Core challenge list](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/)

The repair procedure was developed by observing a real save through repeated recovery attempts and checking the resulting awards in-game. It is an independent community workaround, not supported by Ubisoft or Valve. No personal saves are distributed with it.
