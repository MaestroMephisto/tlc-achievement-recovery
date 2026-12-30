# What I learned from my save

A save can record a completed objective while Steam or Ubisoft Connect still shows it as locked. An objective can span a statistic, several quest steps, a world encounter or shop inventory. The evidence comes from a single playthrough, so it shows what worked there and leaves the general cause open.

[Envelope](#envelope) · [Save and platform](#state) · [Records](#records) · [Worked example](#crystals) · [Evidence](#timeline) · [Extending](#extend) · [Code map](#code)

<a name="envelope"></a>
## Opening the right snapshot

```text
slot ZIP (SaveSlot1, 2 or 3)
 ├─ lastSavedFolder.txt ── text "<timestamp>"
 │                              │ selects
 └─ Save_<timestamp>/ ◄─────────┘
     └─ PopSaveGameSlot…Index0.AlkSave
          ├─ outer header: 1,074 bytes
          └─ GZIP ─► 21-byte prefix + UTF-8 JSON
```

The pointer selects the active snapshot. Its timestamp stays text because it can exceed JavaScript's safe integer range. The browser can analyze and compare older snapshots. Both apps only edit the active snapshot on the test copy.

In the [tested layout](TECHNICAL.md#archive-and-save-validation), two little-endian 64-bit lengths at offsets 1,058 and 1,066 give the decompressed and compressed sizes. A 32-bit JSON byte length sits at offset 17 of the decompressed block. The GZIP section is a single member with zero flags.

The reader checks the pointed save's ZIP CRC, GZIP integrity and all three lengths. The writer updates those lengths, reparses the edited JSON and verifies the rebuilt archive. Each engine keeps large integers exact. TypeScript preserves the original tokens wherever they stay untouched. Python locates and replaces the exact serialized records it edits. The archive comparison checks other entries byte for byte. ZIP metadata and compressed bytes can differ between implementations.

The meaning of the other header and prefix bytes is unknown. A structurally valid file also leaves open how the game and platforms will react to it.

<a name="state"></a>
## Saved state and platform status

`Ended` is a local quest state. A Steam achievement or Ubisoft Connect award is a separate observation. The application reads the save and has no view of your account.

Ubisoft Connect Core challenges also form their own namespace. A [public index](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/) lists 17, including objectives without Steam counterparts. The two tested Core repairs cover **The Silver Claw** and **Mixologist**. The Core group also includes *Wak Wak Tisane*, which requires *Mask of Darkness*. The player can check its Core status in Ubisoft Connect. [Core coverage and investigation notes](DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

Platform progress is its own claim. In my case the challenge showed Mixologist at 2/3 although the save held all three efficiency upgrades. One **hypothesis** is that the account advances from individual events and had missed an earlier one. The accounting of individual events on the platform remains unknown.

<a name="records"></a>
## Records that matter

| Record | How it is identified | Why it matters |
| --- | --- | --- |
| Quest | GUID, or an exact internal name in several repairs | Holds the stage of an objective |
| Quest element | `m_saveID` inside `m_questElementsFlatList` | Conditions and actions have separate states and counts. Element 0 is the root of the quest |
| Statistic | Signed `m_hashCodeStatData` | Global progress, separate from the quest condition |
| Items and vendor stock | `m_itemType` in the player or vendor inventory | Purchases must agree with the upgrade level |
| Encounter | Scene and entity `m_objectGUID` | Stores whether a wave was cleared and can spawn again |

For the tested format, the quest container’s own `m_currentState` can stay at `DataNotLoaded` after the root element has ended. Compare the root and the relevant child conditions together. Air Dancer and the crystals quest also contain repeated action names, so keep each action’s ID.

In the browser, **Compare** aligns selected fields by persistent identity, with some name fallbacks and ambiguity warnings. It covers an allowlist, so fields such as spawn index lists or the new-item list are outside it. An empty comparison can still hide a relevant change.

<a name="crystals"></a>
## Worked example with All the Time in the World

The quest is `!SpoilOfWar_EarnCrystals`, the statistic hash is `459411207` and the target is 10,000.

1. I set the global statistic to 9,999 and left the quest condition at zero. I collected 121 crystals. The condition reached 121, the statistic stayed at 9,999 and the achievement stayed locked.
2. I set the quest condition to 9,999 too and reset action 4 to `Unavailable`. When I picked up more crystals, the global statistic reached 10,000 and the achievement unlocked.

The current repair requires recorded progress of at least 10,000 and a fully ended quest. It sets the statistic to 9,999 and prepares these elements together:

| Element ID | State | Waiting | Count |
| --- | --- | --- | --- |
| 0, root | `Started` | no | 0 |
| 1, condition | `Started` | yes | 9,999 |
| 2–4 | `Unavailable` | no | 0 |
| 5, parent sequence | `Started` | yes | 0 |

This **synthetic fragment**, shortened from the schema, shows where the condition count lives:

```json
{"m_saveID": 1, "m_currentState": "Started", "m_waitForCondition": true,
 "m_logInfoState": "Started", "m_currentCount": 9999}
```

<a name="timeline"></a>
## What failed and what worked

Outcomes in the same trial are related observations.

| Stage | Result | What I learned |
| --- | --- | --- |
| Partial counter changes | Air Dancer and Crystals failed | A global counter alone was insufficient |
| Crystals condition and follow-up | Succeeded | Related steps needed rearming together |
| Combined combat test | Air Dancer (29) and Shock Trooper (19) succeeded | Both successes came from the same combined test |
| Post-encounter replay | The Maneater and Parallel Universe succeeded | Replaying later actions preserved the recorded Manticore or alternate Sargon death |
| Same replay trial | Silver Claw, An Honorable End and final-purchase-only Mixologist failed | A replay can bring the save back to a completed state while the reward stays absent |
| Encounters and potions | Silver Claw and Mixologist succeeded. An Honorable End failed | A fresh fight or transaction can matter when a replay leaves the award absent |
| Coordinated rollback | An Honorable End succeeded | One reported success |

**Silver Claw** succeeded after a new fight against the restored single-enemy wave. **Mixologist** succeeded after all three efficiency purchases, starting from a test copy with the upgrade level reset to zero, the items removed, stock restored and the purchase cost refunded.

For **An Honorable End**, I got duplicate insignias when I defeated the respawned warriors. The achievement stayed locked. I unlocked it after rolling back the quest, encounters and insignias together and fighting the warrior in the Tower of Silence. I have no snapshot from after the award, so I can’t isolate which change made the difference.

For **Warrior Within**, I found one pending condition, `Focus Anti Air`. I had probably never used Shahbaz’ Spirit. I unlocked the achievement by using that surge on my original save, without any edits. I exclude it from the recovery count.

I don’t know whether cloud transfers contributed to the other issues.

## An open case you can test

For **Time Served**, both variants passed file checks. The [`sequence` copy loaded and responded to input on Steam for Windows](LOAD_TESTS.md#results). The achievement was already unlocked. Ri-Dearg later [reported an unlock on Steam](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/3) with the GitHub Pages web app after finishing the game. That report covers only `replay`.

The [catalog](../web/src/objectives.json) maps `time-served` to `!Jailer Death Manager`, quest GUID `6fd719fd24ad6de47bc239da093262fe`. The similarly named `Jailer Escape Management` tracks a different event. The [browser code](../web/src/trials.ts) and [desktop module](../tlc_trials.py) check for a unique matching quest, the layout and the expected step names. For a fully completed matching sequence, the variants differ in one follow-up step.

| `m_saveID` | Role | `replay` | `sequence` |
|---|---|---|---|
| 0 and 4 | Root and sequence | `Started` | `Started` |
| 1 | Jailer death condition | Keep `Ended` | Keep `Ended` |
| 2 | Achievement action | `DataNotLoaded` | `DataNotLoaded` |
| 3 | Follow-up action | Leave unchanged | `Unavailable` |

The table shows `m_currentState`. For steps it rewrites here, [`setState`](../web/src/recovery.ts) also sets `m_waitForCondition` to `false`, `m_logInfoState` to `NotStarted` and `m_currentCount` to zero. The death condition stays intact. If the follow-up is already unavailable, both apps omit the redundant second variant.

In the browser, mark the achievement **Still locked** in **Analyze**. On desktop, click **Inspect save** and choose **Time Served** under **Experimental**. Try `replay` first. Only if the award stays locked, start again with the **original ZIP** and try `sequence` if offered. Report whether the copy loaded, whether the Jailer stayed defeated and which platform registered the achievement. Once the platform records the award, restoring a save should leave it unlocked. You can no longer test the other variant independently on that account.

<a name="extend"></a>
## Adding a diagnostic

Start with a read-only observation and treat a repair as a separate step.

1. **Capture a pair.** Take private snapshots of the same slot just before and after one qualifying action.
2. **Resolve identity.** Use a quest GUID, element ID, statistic hash, item type or scene and entity ID. Check the raw schema if Compare misses it.
3. **Reject guesses.** A similar name is insufficient. `Jailer Escape Management` is a different event from Time Served's death manager, and `MindBling` belongs to DLC. Require exactly one match and report unknown otherwise.
4. **Describe the evidence.** An observation profile identifies the local records. The evidence entries hold provenance, trial IDs and outcomes. Add them to the shared catalog and document which fields to preserve. [Catalog contract](DIAGNOSTIC_CATALOG.md) · [Catalog JSON](../web/src/objectives.json)
5. **Test with synthetic data.** Include a positive case, a negative or control case, and missing or duplicate records.
6. **Test edits on a copy.** Experimental trials are available in the browser and on the desktop app’s **Experimental** and **DLC · Mask of Darkness** tabs. Verify that Python and TypeScript propose the same changes for each method on the same input.
7. **Verify outcomes separately.** Record file checks, game behavior and each platform's status.

The [reporting guide](INVESTIGATING_OTHER_OBJECTIVES.md#what-to-report) explains which details to send. For example, for **Deadly Trap** a useful comparison would follow one spike kill. Check the change to `m_currentCount` on step 1 and `m_value` on candidate statistic `-108326301`. Steps 2 and 4 share the same name in the expected layout, so include their IDs and states. If a record is missing, say so. Keep the underlying ZIP and full comparison private.

<a name="code"></a>
## Code map

| File | Role |
| --- | --- |
| [`save-archive.ts`](../web/src/save-archive.ts) | ZIP, pointer, envelope and verified output |
| [`save-json.ts`](../web/src/save-json.ts) | Strict parsing and targeted rewriting |
| [`compare.ts`](../web/src/compare.ts) | Read-only comparison of selected fields |
| [`objectives.json`](../web/src/objectives.json) | Coverage, profiles and evidence |
| [`observations.ts`](../web/src/observations.ts) | Read-only quest observations |
| [`recovery-suggestions.ts`](../web/src/recovery-suggestions.ts) | Suggests an approach using the observed steps and candidate counters |
| [`trials.ts`](../web/src/trials.ts) | Builds one experimental method at a time and checks it again against the supplied save |
| [`recovery.ts`](../web/src/recovery.ts) | Browser repair rules |
| [`worker-api.ts`](../web/src/worker-api.ts) | Connects the browser operations |
| [`tlc_recovery_gui.py`](../tlc_recovery_gui.py) | Desktop controls and in-game instructions |
| [`tlc_trials.py`](../tlc_trials.py) | Desktop experimental methods for 23 base achievements and 7 DLC achievements |
| [`tlc_achievement_recovery.py`](../tlc_achievement_recovery.py) | Python reference engine shared by the desktop and command line |
| [`tlc_objective_catalog.py`](../tlc_objective_catalog.py) | Local validation and coverage report |
| [`tests/web_regression.py`](../tests/web_regression.py) | Python and TypeScript parity plus archive checks |
