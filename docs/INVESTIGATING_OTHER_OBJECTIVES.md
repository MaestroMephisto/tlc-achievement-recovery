# Investigating an objective outside the repair list

The guides in [English](../guides/Guide_EN.md), [Italian](../guides/Guida_IT.md), [German](../guides/Guide_DE.md), [Spanish](../guides/Guide_ES.md) and [French](../guides/Guide_FR.md) list the eight previously successful edits. They also explain how to identify an unused Athra Surge for Warrior Within. Both the browser and the current desktop app offer a test ZIP for each of the 29 base achievements when the necessary records exist.

- **Browser.** Open one slot ZIP and mark the award **Still locked** in **Analyze**. Choose [one method](DIAGNOSTIC_CATALOG.md#test-zips-from-one-save), preview it in **Repair** and download the temporary ZIP.
- **Desktop.** Use the [full project ZIP](TECHNICAL.md#desktop-setup). Select your slot under **Source ZIP** and click **Inspect save**. For one of the 23 experimental base achievements, open **Experimental** and choose **Achievement** and **Method**. Click **Preview**, review the changes and confirm eligibility, backup and risk. Create a separate file with **Create test ZIP**.

For the eleven DLC achievements, choose **Mask of Darkness (Steam DLC)** in **Analyze** or **DLC · Mask of Darkness** on desktop. Seven have experimental tests when the required sequence is present. The other four are for investigation only.

After each test, close the game, move the test slot out of `Saves` and restore your original folder. Never merge them. Start each variant from the original ZIP. The browser also lets you compare snapshots and export a small JSON result to share manually. Keep your save and full comparison private.

## Find the exact objective

| Catalogue | Where to check |
|---|---|
| Steam achievements, including DLC | [Steam's official achievement list](https://steamcommunity.com/achievements/2751000) lists 40 entries. Check the actual status in your own Steam library. |
| Ubisoft Connect achievements | Check the game in the Ubisoft Connect session linked to your copy. Steam’s list is useful for matching names. Check each platform independently when recording an outcome. |
| Ubisoft Connect Core challenges | [Ubisoft's instructions](https://www.ubisoft.com/en-us/help/article/000071610) explain how to open the **Core** tab. [Exophase's public index](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/) lists the 17 challenges included in the diagnostic catalog. Use the actual Core tab for your account’s status and read the [Core coverage and investigation notes](DIAGNOSTIC_CATALOG.md#ubisoft-connect-core). |

## Try the least invasive check first

1. **Check both platforms.** For an achievement already marked earned in Ubisoft Connect, try a fresh online launch with your usual linked accounts and recheck Steam before touching the save. For a Core challenge, check the Ubisoft Connect **Core** tab. Player reports include cases where Ubisoft Connect showed the achievement and Steam lagged behind. [Steam player reports](https://steamcommunity.com/app/2751000/discussions/0/592906052488503328/)
2. **Replay a qualifying action through normal gameplay.** For repeatable actions, do one that exactly matches the requirement after restarting the game. For a one-time event, back up your current `Saves` folder and use a separate copy of an earlier save if you have one. Keep the test copy out of cloud saves and restore your current slot after the check. If you have no snapshot from before the event, you can still record what you see and report it.
3. **Compare snapshots if the first ZIP leaves the relevant record uncertain.** Where possible, use two snapshots of the same slot taken immediately before and after just that action. **Compare** can show changes in supported quest, statistic, inventory, upgrade and encounter records. A difference is a lead. If Compare displays no difference, the relevant record may be outside its coverage. Check the actual platform award independently.

## Cases to investigate

| Objective or symptom | What the public reports establish |
|---|---|
| Air Dancer and Shock Trooper | Multiple players reported missing awards after attempting the combat requirements. These objectives already have recovery procedures from the original playthrough. [Player-support thread](https://steamcommunity.com/app/2751000/discussions/2/4514381702612978844/) · [Separate Shock Trooper report](https://steamcommunity.com/app/2751000/discussions/0/6149188575099715014/) |
| Time Served | A player reported success after replaying up to the relevant encounter. See also the [separate web app test](DIAGNOSTIC_CATALOG.md#community-reports). [Player-support thread](https://steamcommunity.com/app/2751000/discussions/2/590651049589628449/) |
| The True Moon | A player reported that repeating the Moon Gatherer quest from an earlier save worked in their case. The project has no validated repair for it. [Player-support thread](https://steamcommunity.com/app/2751000/discussions/2/4763207322159023082/) |
| Mask of Darkness achievements | A player reported several missing awards, including *Remember Me, Remember You, Remember Us* and *Easy Come, Easy Go*. The project has no validated DLC repairs. [Player-support thread](https://steamcommunity.com/app/2751000/discussions/2/805720717850259919/) |
| Wrathful Challenge (Ubisoft Core) | A player reported trouble with the counter for defeating seven Wraths. The project has no validated repair for it. [Player report](https://steamcommunity.com/app/2751000/discussions/0/580551263528191174/) · [Public Core index](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/) |

These reports help identify candidates for testing. There are no reliable frequency estimates in these sources. Achievement completion percentages measure recorded unlocks across players and cannot tell us how often an award failed after someone met the requirements.

## Testing a candidate repair

A finished save can show which records the game kept after an objective. To simulate a missing trigger, change the relevant local state on a separate copy and leave the underlying earned progress intact. The status shown on a Steam or Ubisoft account is a separate observation.

Start with the candidate that best fits the observed records. Test other candidates separately from the same backed-up state when the evidence supports them.

| Observed state | Candidate to test |
|---|---|
| A defeated boss with identifiable saved actions that follow the death check | Replay the saved actions and preserve the recorded death. This is the existing approach for The Maneater and Parallel Universe. |
| A repeatable action with a separate quest condition and counter | Confirm which counter and condition the action changes, then test rearming them together. Use a matched before-and-after pair to identify unfamiliar values. |
| A one-off action involving a quest stage, encounter or vendor | Compare the additional records involved. The Silver Claw required restoring the encounter. Mixologist required consistent player upgrades, inventory and shop stock. |

Log the objective, game version, platform, starting state, method, and file verification for each trial. Record the platform outcome separately as **recovered**, **still locked**, or **not tested**. Count repeated attempts from the same case together when summarizing the outcomes. Publish a success ratio only alongside the number of comparable cases tested, with the method and version identified.

### Local observations and community reports

The [base-game loading tests](LOAD_TESTS.md#results) used an account with all 29 achievements already unlocked. The community reports below describe separate tests with locked achievements.

| Objective | Candidate and result |
|---|---|
| **Time Served** | The [two variants for the Jailer](SAVE_INVESTIGATION.md#an-open-case-you-can-test) differ in how they handle step 3 after the award action. Reusing the existing replay method on a temporary copy produced a valid ZIP. Only the candidate quest changed and the recorded death stayed intact. The original archive's SHA-256 stayed the same. The `sequence` copy loaded in game. Ri-Dearg [reported a Steam unlock](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/3) with `replay` in the web app after finishing the game. |
| **Natural Resources** | With no ingots left to collect, Ri-Dearg used `replay` in the web app and [reported a Steam unlock on load](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/4). |
| **The True Moon** | The Moon Gatherer quest banner appeared when the `sequence` copy loaded. A pair of snapshots immediately before and after the final turn-in could help identify the award action. |
| **Written in the Sand** | The game autosaved after loading the `sequence` copy. Step 30 (`Achievement`) returned to `Ended`. A player with the award still locked would need to check the platform after loading. |
| **Deadly Trap** | A matching quest is present. The examined snapshots did not establish the corresponding counter and how a qualifying kill updates it. Compare one qualifying kill through normal play. |
| **Wrathful Challenge** | The name search found no matching quest in the examined snapshots. A before-and-after pair around a qualifying Wrath defeat could help identify a counter without relying on the quest name. |

## What to report

Use the [recovery result form](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml) for one objective and platform at a time. A failed load, a trial that leaves the objective locked, or a successful retry through normal play can all help narrow down the cause.

```text
Objective and category (base game, DLC or Core)
Game version and storefront
What I had already done in the game
Status before the test on Steam and/or Ubisoft Connect
Tool and method, or the normal action I retried
Did the copy load? What did I do next?
Status after the test on each platform
Optional technical details (record ID, field, old value -> new value)
```

For a browser experiment, **Download result report** saves just the objective, method and outcome as JSON. You can attach that report. If you compared snapshots, include only relevant, manually reviewed changes. Keep your save ZIPs, full comparison, personal paths and account identifiers private.

A candidate save change needs evidence specific to that objective. For a counter, identify what the legitimate action changes and whether an associated quest condition also changes. For a one-time event, capture its quest and encounter changes. For a shop objective, check the relationship between the purchase, inventory and shop stock. A repair can be verified only by reproducing the missing award and confirming the outcome in-game. Synthetic tests can verify file handling and the intended change to a record.
