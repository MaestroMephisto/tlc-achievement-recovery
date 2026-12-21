# What I learned from my save

**English** · [Italiano](INDAGINE_SALVATAGGI.md)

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

The pointer selects the active snapshot. Its timestamp stays text because it can exceed JavaScript's safe integer range. Analysis and comparison can open older snapshots, while repair always targets the active one.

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

**Compare** aligns selected fields by persistent identity, with some name fallbacks and ambiguity warnings. It covers an allowlist, so fields such as spawn index lists or the new-item list are outside it. An empty comparison can still hide a relevant change.

<a name="crystals"></a>
## Worked example with All the Time in the World

The quest is `!SpoilOfWar_EarnCrystals`, the statistic hash is `459411207` and the target is 10,000.

1. A partial test set the global statistic to 9,999 and left the quest condition at zero. Collecting 121 crystals advanced the condition to 121. The statistic stayed at 9,999 and the award stayed locked.
2. The next test brought the quest condition to 9,999 and reset action 4 to `Unavailable`. Further collection took the global statistic to 10,000 and the player reported the award.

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

For **An Honorable End**, respawning the warriors duplicated insignias without granting the award. A rollback of quests, encounters and insignias, followed by the Tower of Silence fight, worked once. The result comes from the player’s report. A post-award snapshot is unavailable and the contribution of each change remains unknown.

For **Warrior Within**, I found one pending condition, `Focus Anti Air`. I had probably never used Shahbaz’ Spirit. I unlocked the achievement by using that surge on my original save, without any edits. I exclude it from the recovery count.

I don’t know whether cloud transfers contributed to the other issues.

For **Time Served**, a structural check produced a valid ZIP and preserved the death condition. The recovery playtest remains pending.

<a name="extend"></a>
## Adding a diagnostic

Start with a read-only observation and treat a repair as a separate step.

1. **Capture a pair.** Take private snapshots of the same slot just before and after one qualifying action.
2. **Resolve identity.** Use a quest GUID, element ID, statistic hash, item type or scene and entity ID. Check the raw schema if Compare misses it.
3. **Reject guesses.** A similar name is insufficient. `Jailer Escape Management` is a different event from Time Served's death manager, and `MindBling` belongs to DLC. Require exactly one match and report unknown otherwise.
4. **Describe the evidence.** An observation profile identifies the local records. The evidence entries hold provenance, trial IDs and outcomes. Add them to the shared catalog and document which fields to preserve. [Catalog contract](DIAGNOSTIC_CATALOG.md) · [Catalog JSON](../web/src/objectives.json)
5. **Test with synthetic data.** Include a positive case, a negative or control case, and missing or duplicate records.
6. **Test edits on a copy.** Experimental trials are available in the browser. Keep Python and TypeScript in sync for established repairs.
7. **Verify outcomes separately.** Record file checks, game behavior and each platform's status.

The [investigation guide](INVESTIGATING_OTHER_OBJECTIVES.md) explains what to report while keeping saves and account details private.

<a name="code"></a>
## Code map

| File | Role |
| --- | --- |
| [`save-archive.ts`](../web/src/save-archive.ts) | ZIP, pointer, envelope and verified output |
| [`save-json.ts`](../web/src/save-json.ts) | Strict parsing and targeted rewriting |
| [`compare.ts`](../web/src/compare.ts) | Read-only comparison of selected fields |
| [`objectives.json`](../web/src/objectives.json) | Coverage, profiles and evidence |
| [`observations.ts`](../web/src/observations.ts) | Read-only quest observations |
| [`trials.ts`](../web/src/trials.ts) | Isolated experimental edits for the base game |
| [`recovery.ts`](../web/src/recovery.ts) | Browser repair rules |
| [`worker-api.ts`](../web/src/worker-api.ts) | Connects the browser operations |
| [`tlc_achievement_recovery.py`](../tlc_achievement_recovery.py) | Python reference implementation |
| [`tlc_objective_catalog.py`](../tlc_objective_catalog.py) | Local validation and coverage report |
| [`tests/web_regression.py`](../tests/web_regression.py) | Python and TypeScript parity plus archive checks |
