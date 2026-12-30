# Diagnostic catalog

In the browser, open a slot ZIP to analyze its active snapshot. In **Analyze**, filter the catalog by Steam base game, *Mask of Darkness*, or Ubisoft Connect Core. The catalog lists 29 Steam base-game achievements, 11 DLC achievements, and 17 Core challenges. The view and labels are available in the five browser interface languages. Historical notes are shown in English. [Steam DLC catalogue](https://truesteamachievements.com/game/Prince-of-Persia-The-Lost-Crown/dlc)

Each row separates save progress, diagnostic coverage and the platform status you choose. Check the award on its platform and mark it **Still locked** in the active snapshot. Choose an established repair or one experimental method and review it in **Repair**. Confirm that you earned the objective, have a backup and understand the risk before downloading the modified test ZIP. The app keeps platform declarations in memory for the current ZIP.

In the [current desktop app](TECHNICAL.md#desktop-setup), choose **Source ZIP** and click **Inspect save**. The **Repairs to replay** tab offers six base achievements and two Core challenges. For the other 23 base achievements, select one **Achievement** and **Method** under **Experimental**, then click **Preview**. Confirm the requirements, locked award, backup and risk before clicking **Create test ZIP**. Use the browser for the full catalog, snapshot comparison and JSON result reports.

From a source checkout, `python tlc_objective_catalog.py` validates the shared catalog and lists its coverage. The adapter uses the Python standard library and reads just the local catalog. The `repair` command in `tlc_achievement_recovery.py` covers the eight established procedures.

## Coverage

| Category | Supported | Experimental | Unknown |
| --- | --- | --- | --- |
| Steam base game | 6 | 23 | 0 |
| Steam DLC | 0 | 8 | 3 |
| Ubisoft Connect Core | 2 | 0 | 15 |

[Loading tests on Steam for Windows](LOAD_TESTS.md#results) covered one copy for each of the 29 base achievements. All 29 were already unlocked. These tests measured loading only. The table counts objectives by repair category. The two community reports below concern individual methods within the 23 experimental objectives.

Of the eight experimental DLC entries, seven offer test ZIPs on compatible saves. **Broken Mask** has candidate observations only. Together with the three unmapped achievements, that leaves four without a test ZIP.

An experimental mapping identifies candidate records for investigation. The player verifies the award independently on the relevant platform. The Core group also covers Wak Wak Tisane, which requires the DLC.

### Community reports

Ri-Dearg submitted both reports. Each attached JSON identifies the objective, method and outcome. The issue describes the platform, app and starting state.

| Achievement | Method | Platform and app | Reported outcome | Source |
| --- | --- | --- | --- | --- |
| Time Served (The Jailer) | `replay` · award step only | Steam · GitHub Pages web app | Unlocked after finishing the game. | [#3](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/3) |
| Natural Resources | `replay` · saved statistics action only | Steam · GitHub Pages web app | Unlocked on load with all ingots already collected. | [#4](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/4) |

These are separate from the author's six base-game recoveries. Neither report covers the desktop or offline app, other platforms, the Jailer's `sequence` variant or the `condition` and `counter` variants for Natural Resources.

### Test ZIPs from one save

Six base achievements have an established ZIP procedure. The remaining 23 have **experimental edits in both the browser and the current desktop app**, including alternatives for **Warrior Within** if normal use of the missing surge fails. The following methods are available on matching completed records. Record matching does not prove that the game will replay an action. [Steam achievement requirements](https://steamcommunity.com/achievements/2751000)

| Objectives | Independent experiments |
|---|---|
| Time Served, The Forest Trespasser, Snake in the Sand, The Storm Master, Fists & Arrows, The White Lion, King of Kings, The End of Time | Replay the award alone or include the subsequent actions in the boss sequence. Both preserve the recorded defeat. The broader variant can also repeat scripted changes to the level. |
| A Warrior’s End, The True Moon, Written in the Sand | Replay the proposed award step alone or include the immediate follow-up steps. Preserve the general’s defeat, final conversation or fresco milestone and nested quest branches. |
| Deadly Trap, Natural Resources | Reset the quest count to four and repeat a qualifying action. A separate variant also sets the proposed global statistic to four if unique and at least five. A third option replays the saved statistics action without requiring another pickup or kill. |
| Betrayal, Blessing of Shamshir, Charitable Soul, Elixir of Gods, Glory of Faravahar, Tools of a Prophet, Tree of Life | Replay the statistics or achievement action, or reopen the conditions for the game to check. Inventory and purchases are preserved. Some conditions may require a new event that is no longer available. |
| Cyra’s Last Hope, Spectre of the Seas | Replay the proposed action or reopen the visit and return to the location. The secret place quest is a particularly uncertain match for the herbalist’s camp. |
| Warrior Within | Replay the statistics action or reopen only Shahbaz’ Spirit and use it in combat. The other nine uses stay recorded. |

If the prerequisite is complete but the follow-up stalled, the app can retry the action alone. For a pending condition it can reload a waiting check while preserving its count. A missing, ambiguous or incompatible quest can prevent a trial. Always begin each variant from the same backed-up ZIP. The browser’s optional JSON result contains just `objectiveId`, `method` and `outcome`. Share it manually. Restore the original after every test.

### Mask of Darkness

The desktop **DLC · Mask of Darkness** tab and the browser’s DLC filter list all eleven achievements. Eight have candidate observations. Seven have experimental edits. None has an in-game recovery result. [Story progression reference](https://www.powerpyx.com/prince-of-persia-the-lost-crown-mask-of-darkness-dlc-trophy-guide-roadmap/)

| Achievement | Evidence and trial |
| --- | --- |
| The Dead Die Twice | The quest containing Defeat Uvishka (#11) is complete in all 12 inspected snapshots from the same playthrough. #12 and #16 are unnamed actions. Each variant reopens only the root, sequence #30 and one of these actions. Neither is known to grant an award. |
| Total Recall, Health Is Wealth, Thoughtful Accessories, Two Birds with One Saw | Each quest has a named DLC achievement action at #2. Retry it only if the matching sequence and all required conditions are complete. |
| Cut the Power, Easy Come, Easy Go | The silent quests identify four defeated sentinels or the defeated undead master respectively. Step #2 is unnamed, so the proposed link is weaker. The undead master is a separate encounter from Uvishka. |
| Broken Mask | Observe the Radjen fight and quest-end steps. No isolated achievement action identified. |
| Remember Me, Remember You, Remember Us | No reliable match for the three areas. Compare snapshots before and after each area in the browser. |

All twelve snapshots already include the victory. These copies cannot establish which step changed when the platform awarded the achievement. To investigate further, compare one snapshot immediately before the fight with one after it and another at quest completion. Check Steam separately. For Total Recall, compare two snapshots around one memory fragment.

### Ubisoft Connect Core

Core challenges have independent objectives and progress in Ubisoft Connect. For example, Lord of Wisdom calls for twenty amulets, while the Steam achievement Tools of a Prophet is about collecting all the base-game amulets. Record their outcomes separately, even if they involve the same game action. Compare the public index with the **Core** tab for your copy and account. [Core challenge index on Exophase](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/) · [Ubisoft Connect challenge help](https://www.ubisoft.com/en-us/help/article/000071610) · [Steam achievement list](https://steamcommunity.com/achievements/2751000)

The catalog displays the requirements in the five browser languages. The two verified repairs belong to **The Silver Claw** and **Mixologist**. Each of the remaining 15 is listed as **Unknown**, with its requirement and the read-only comparison workflow. Their presence records catalogue coverage. Successful recovery still needs evidence for the specific challenge.

| Challenge | Useful next observation |
| --- | --- |
| Wrathful Challenge | Compare the save immediately before and after defeating one Wrath and record the Core counter at each point. |
| No Strings Attached | Repeat the same observation around one Puppet Soldier defeat, using a separate report from Wrathful. |
| Student No More | Compare a save immediately before and after a victory over the Master. Identify the specific encounter before proposing a mapping. |
| Boost for Good Measure | Observe the save around the acquisition of a temporary boost. A field for permanent health progression answers a different question. |

## Data contract

- `web/src/objectives.json` defines scope, objectives and evidence using schema version 1. Its objective IDs are stable. A `repairId` points to one of the eight registered repairs. The loader validates this set against the registered repairs in Python and TypeScript.
- `web/src/observations.ts` resolves candidate quest GUIDs exactly, identifies elements by save ID and looks up the two candidate statistics by signed ID. The Warrior Within profile uses the existing internal quest name and the prefix of its Athra conditions. Missing, ambiguous and unreadable records produce an unknown observation with a reason. `web/src/recovery-suggestions.ts` uses observations from the active snapshot to propose a method and list relevant steps. The proposal remains separate from the repair engine.
- `web/src/trials.ts` in the browser and `tlc_trials.py` on desktop check the base-game quest GUID, unique step IDs, expected sequence and action fields before building independent edits. `web/src/worker-api.ts` returns the available methods on the active snapshot. Preview and download resolve the method again from the original ZIP and reject a trial combined with a standard repair. Technical details show each edited field. The eight established repairs keep their existing IDs and guards.
- Each historical observation has an evidence ID, trial ID, objective ID, source type and outcome. The trial ID groups outcomes from the same combined attempt. A structural ZIP check uses the outcome `not-tested-in-game`. Historical successes and failures can coexist for the same objective.
- The evidence summaries come from a single playthrough and a separate structural ZIP check. The source archives and derived private dataset stay outside distribution. The observed records describe the selected snapshot. Platform status is supplied by the player and starts as unknown.

## Evidence still needed

| Candidate | Next verification |
| --- | --- |
| Time Served | A Steam unlock was reported for `replay`. The broader `sequence` variant still needs an unlock result on a locked account. |
| Deadly Trap | Compare snapshots around one qualifying kill to verify the statistic mapping. |
| The True Moon | Compare the state before and after the final conversation to verify which steps handle the award. |
| Tools of a Prophet | Verify the Scholar collection check against the last base amulet. The similar MindBling record belongs to the DLC. |
| The End of Time | Check the result of replaying the Vahram God Death award step on a player’s locked account. |

The [investigation guide](INVESTIGATING_OTHER_OBJECTIVES.md) explains how to report another case.
