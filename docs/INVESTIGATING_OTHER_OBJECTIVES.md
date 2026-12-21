# Investigating an objective outside the repair list

The [English guide](../guides/Guide_EN.md) and [Italian guide](../guides/Guida_IT.md) list the eight previously successful edits. They also explain how to identify an unused Athra Surge for Warrior Within. In the browser, each base achievement also has a path to a test ZIP when the necessary records exist. Open one slot ZIP and mark the award **Still locked** in **Analyze**. Choose [one method](DIAGNOSTIC_CATALOG.md#test-zips-from-one-save), preview it in **Repair** and download the temporary ZIP. Restore your original after each test and start each variant from the original ZIP. You can manually share the small result JSON containing the objective, method and outcome. Keep your save and full comparison private.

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
| Time Served | A player reported success after replaying up to the relevant encounter. The project has no validated repair for it. [Player-support thread](https://steamcommunity.com/app/2751000/discussions/2/590651049589628449/) |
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

### First local observations

| Objective | Candidate and result |
|---|---|
| **Time Served** | A completed boss quest contained a death check followed by award-related actions. Reusing the existing replay method on a temporary copy produced a valid ZIP. Only the candidate quest changed and the recorded death stayed intact. The original archive's SHA-256 stayed the same. Whether this triggers the award in-game is **untested**. |
| **The True Moon** | Quest names and elements related to the Moon Gatherer are present. The examined snapshots did not provide a matching before-and-after transition for a specific award action. Compare the last turn-in if a pair becomes available. |
| **Deadly Trap** | A matching quest is present. The examined snapshots did not establish the corresponding counter and how a qualifying kill updates it. Compare one qualifying kill through normal play. |
| **Wrathful Challenge** | The name search found no matching quest in the examined snapshots. A before-and-after pair around a qualifying Wrath defeat could help identify a counter without relying on the quest name. |

## What to report

Open a [GitHub issue](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues) with the exact objective, platform or storefront, game version, whether DLC is involved, the action you performed, and what each platform showed before and after. Include whether a clean launch or a repeatable action changed the outcome. A short, manually reviewed comparison excerpt can help if it contains no account data, personal paths or other identifying details. Keep original saves, ZIPs, full reports and account identifiers private.

A candidate save change needs evidence specific to that objective. For a counter, identify what the legitimate action changes and whether an associated quest condition also changes. For a one-time event, capture its quest and encounter changes. For a shop objective, check the relationship between the purchase, inventory and shop stock. A repair can be verified only by reproducing the missing award and confirming the outcome in-game. Synthetic tests can verify file handling and the intended change to a record.
