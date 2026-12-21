"""Isolated desktop trials for base-game and DLC objectives, mirroring web/src/trials.ts."""
import copy
import json
from pathlib import Path
import re
from dataclasses import dataclass, field
from typing import NamedTuple

import tlc_achievement_recovery as recovery
from tlc_objective_catalog import load_catalog


class _Layout(NamedTuple):
    sequence: int
    action: str
    tail: int | None = None  # Last linear step before a story quest branches.


_BOSSES = {
    "fists-and-arrows", "king-of-kings", "snake-in-the-sand", "the-forest-trespasser",
    "the-storm-master", "the-white-lion", "time-served", "the-end-of-time", "a-warriors-end",
}
_LAYOUTS = {
    **dict.fromkeys(_BOSSES, _Layout(4, "Achievement")),
    "fists-and-arrows": _Layout(12, "Achievement"),
    "the-white-lion": _Layout(10, "Achievement"),
    "a-warriors-end": _Layout(32, "Achievement", 13),
    "the-true-moon": _Layout(33, "Achievement", 32),
    "written-in-the-sand": _Layout(101, "Achievement", 33),
    "cyras-last-hope": _Layout(3, ""),
    "spectre-of-the-seas": _Layout(3, ""),
    "deadly-trap": _Layout(5, "Stat_DeadlyTrap_KillNMYInSpikes"),
    "natural-resources": _Layout(5, "Stats_ShinyRocks_CollectOre_End"),
    "betrayal": _Layout(4, "Achievement_Betrayal_KillNMYWithWarpedOne"),
    "blessing-of-shamshir": _Layout(6, "ActionStats_SharpTool"),
    "charitable-soul": _Layout(13, "Stats_CharitableSoul_CompleteEverySideQuest"),
    "elixir-of-gods": _Layout(4, "Stats_Soltice_HoamaFragments"),
    "glory-of-faravahar": _Layout(4, "Stats_Wisdom_TheNecklaceFullyUpgraded"),
    "tools-of-a-prophet": _Layout(4, "Stat_Scholar_CollectAllStoneOfKnowledge"),
    "tree-of-life": _Layout(12, "Stats_TreeOfLife_SomaHead"),
    "warrior-within": _Layout(14, "Stat_WarriorWithin_UsedAllZoneAbiliies"),
}
_MARKERS = {
    "a-warriors-end": (15, "CHECK ARDASHIR DEATH"),
    "the-true-moon": (27, "Check End Conv TOW"),
    "written-in-the-sand": (25, "UI Notif Quest End"),
    "warrior-within": (9, "Focus Anti Air"),
    "cyras-last-hope": (1, "trophie"),
    "spectre-of-the-seas": (1, ""),
    "deadly-trap": (4, "Stat_DeadlyTrap_KillNMYInSpikes"),
    "natural-resources": (4, "Stats_ShinyRocks_CollectOre_Loop"),
}
_CANDIDATE_STATS = {"deadly-trap": -108326301, "natural-resources": 374574128}
_ATHRA_GUID = "7efa1c3aa35d06e4dadc41202128c94d"


@dataclass
class _Plan:
    method: str
    quest: dict
    steps: dict
    stat: dict | None = None
    edits: dict = field(default_factory=dict)

    def edit(self, key, status, wait=False, log="NotStarted", count=0):
        before = self.steps[key]
        after = before.copy()
        recovery.state(after, status, wait, log, count)
        if after != before:
            self.edits[key] = after

    def apply(self, save, title):
        details = []
        for key, after in self.edits.items():
            before = self.steps[key]
            fields = ", ".join(f"{k} {before[k]} → {v}" for k, v in after.items() if before[k] != v)
            details.append(f"#{key} {before.get('m_elementName', '')} · {fields}")

        # Stage the exact record substitutions before touching the model. A failed
        # statistic lookup must not leave the quest alone patched in the input.
        staged = copy.copy(save)
        staged.changes = []
        quest = self.quest.copy()
        quest["m_questElementsFlatList"] = [
            self.edits.get(step["m_saveID"], step) for step in self.quest["m_questElementsFlatList"]
        ]
        staged.change(self.quest, quest, f"{title} / {self.method}")
        if self.stat is not None:
            details.append(f"stat {self.stat['m_hashCodeStatData']} · {self.stat['m_value']} → 4")
            staged.change(self.stat, {**self.stat, "m_value": 4}, "candidate statistic")

        for key, after in self.edits.items():
            self.steps[key].update(after)
        if self.stat is not None:
            self.stat["m_value"] = 4
        save.js = staged.js
        save.changes.extend(staged.changes)
        return details


_DLC = json.loads((Path(__file__).parent / "web/src/dlc-layouts.json").read_text(encoding="utf-8"))


def dlc_observations(save, entries):
    """Report only uniquely identified quest steps, independent of trial eligibility."""
    report = {}
    for entry in entries:
        profile = entry.get("profile")
        if not profile:
            report[entry["id"]] = None
            continue
        try:
            quest = recovery.one(save.quest_frame["m_Data"],
                                 lambda q: q.get("m_GUID") == profile["quest"]["guid"], "DLC quest")
            steps = recovery.quest_elements(quest)
            targets = [0, *(step["id"] for step in profile["steps"])]
            report[entry["id"]] = [(i, steps[i]["m_elementName"], steps[i]["m_currentState"]) for i in sorted(targets)]
        except (KeyError, AttributeError, TypeError, recovery.RecoveryError):
            report[entry["id"]] = []
    return report


def _resolve(save, objective):
    identifier = objective["id"]
    profile = objective["profile"]
    dlc = _DLC.get(identifier)
    sequence, expected_action, tail = (_Layout(dlc["sequence"], "") if dlc else _LAYOUTS[identifier])
    boss = identifier in _BOSSES
    warrior = identifier == "warrior-within"
    visit = identifier in ("cyras-last-hope", "spectre-of-the-seas")
    if profile["kind"] == "steps":
        guid = profile["quest"]["guid"]
        conditions = [s["id"] for s in profile["steps"] if s["role"] != "action"]
        action = next((s["id"] for s in profile["steps"] if s["role"] == "action"), None)
    elif warrior and profile["kind"] == "name-prefix":
        guid, conditions, action = _ATHRA_GUID, range(4, 14), 2
    else:
        return []

    quest = recovery.one(save.quest_frame["m_Data"], lambda q: q.get("m_GUID") == guid, "trial quest")
    steps = recovery.quest_elements(quest)
    if steps.keys() != set(range(sequence + 1)):
        return []
    for step in steps.values():
        count = step.get("m_currentCount")
        if (not isinstance(step.get("m_currentState"), str)
                or not isinstance(step.get("m_logInfoState"), str)
                or type(step.get("m_waitForCondition")) is not bool
                or type(count) is not int or abs(count) > 2**53 - 1):
            return []

    def named(key):
        return steps[key]["m_elementName"]

    def status(key):
        return steps[key]["m_currentState"]

    if not str(named(sequence)).startswith("ContentSequenceOf_"):
        return []
    if dlc:
        if (quest.get("m_isSilent") is not dlc["silent"] or quest.get("m_isAnAchievement") is not dlc["achievement"]
                or (dlc["quest"] and quest.get("m_elementName") != dlc["quest"])
                or any(named(int(i)) != name for i, name in dlc["markers"].items())
                or named(sequence) != "ContentSequenceOf_" + named(0)):
            return []
    elif not action or named(action) != expected_action or not conditions:
        return []
    if boss and (not re.search(r"\bdeath\b", str(named(conditions[0])), re.I | re.ASCII)
                 or (tail is None and quest.get("m_isSilent") is not True)):
        return []
    if identifier in _MARKERS:
        key, expected = _MARKERS[identifier]
        if named(key) != expected:
            return []
    if warrior and not all(str(named(key)).startswith("Focus ") for key in conditions):
        return []
    if visit and (quest.get("m_isSilent") is not True
                  or quest.get("m_elementName") != profile["quest"]["name"]):
        return []

    def replay(method, last, first=action):
        plan = _Plan(method, quest, steps)
        plan.edit(0, "Started")
        plan.edit(sequence, "Started")
        plan.edit(first, "DataNotLoaded")
        for key in range(first + 1, last + 1):
            plan.edit(key, "Unavailable")
        return plan

    if dlc:
        # Never clear unfinished DLC conditions, counters, rewards or later story branches.
        if not conditions or any(status(k) != "Ended" for k in (0, sequence, *conditions)):
            return []
        if identifier == "the-dead-die-twice":
            if any(status(k) != "Ended" for k in (12, 13, 16, 21)):
                return []
            plans = []
            for method, target in (("dlcAfterBoss", 12), ("dlcQuestEnd", 16)):
                plans.append(replay(method, target, target))
            return plans
        if action != 2 or status(1) != "Ended" or status(2) != "Ended":
            return []
        return [replay("replay" if dlc["achievement"] else "dlcStep", 2)]

    # Unfinished prerequisites may be refreshed without raising the count.
    if any(status(key) != "Ended" for key in conditions):
        if status(0) != "Started" or status(sequence) != "Started" or status(action) != "Unavailable":
            return []
        plan = _Plan("refresh", quest, steps)
        for key in conditions:
            if status(key) == "Started" and steps[key]["m_waitForCondition"]:
                plan.edit(key, "DataNotLoaded", count=steps[key]["m_currentCount"])
        return [plan]

    # A recorded kill with an in-progress sequence only permits the award replay.
    if any(status(key) != "Ended" for key in (0, sequence, action)):
        if (all(status(key) in ("Ended", "Started") for key in (0, sequence))
                and status(action) in ("Started", "Unavailable", "NotStarted", "DataNotLoaded")):
            return [replay("replay", action)]
        return []

    stat_hash = _CANDIDATE_STATS.get(identifier)

    def rearm(method, stat=None):
        plan = _Plan(method, quest, steps, stat)
        plan.edit(0, "Started")
        plan.edit(sequence, "Started", True)
        plan.edit(1, "Started", True, "NotStarted" if len(conditions) > 1 else "Started",
                  4 if stat_hash is not None else 0)
        for key in range(2, sequence):
            if key not in conditions:
                plan.edit(key, "Unavailable")
            elif not warrior or key == 9:  # Keep the other nine surge uses.
                plan.edit(key, "Started", True, "Started")
        return plan

    plans = []
    if stat_hash is not None:
        stats = [s for s in save.stat_frame["m_gameStatsSaves"]
                 if type(s.get("m_hashCodeStatData")) is int and s["m_hashCodeStatData"] == stat_hash]
        if len(stats) == 1 and type(stats[0].get("m_value")) is int and stats[0]["m_value"] >= 5:
            plans.append(rearm("counter", stats[0]))
        plans.append(rearm("condition"))
    plans.append(replay("replay", action))
    if boss or tail is not None:
        last = sequence - 1 if tail is None else tail
        if any(status(key) != "Unavailable" for key in range(action + 1, last + 1)):
            plans.append(replay("sequence", last))
    elif stat_hash is None:
        plans.append(rearm("surge" if warrior else "visit" if visit else "recheck"))
    return plans


def _trials(save, requested=None):
    try:
        objectives = load_catalog()["objectives"]
    except recovery.SAVE_ERRORS as exc:
        raise recovery.RecoveryError(f"Cannot load the trial catalog: {recovery.describe_save_error(exc)}") from exc
    for entry in objectives:
        layouts = _DLC if entry["category"] == "steam-dlc" else _LAYOUTS
        if (entry["category"] not in ("steam-base", "steam-dlc") or entry["coverage"] != "experimental"
                or entry["id"] not in layouts or requested is not None and entry["id"] != requested):
            continue
        try:
            plans = _resolve(save, entry)
        except (KeyError, AttributeError, TypeError, recovery.RecoveryError):
            # A malformed or ambiguous quest must not disable unrelated trials.
            continue
        for plan in plans:
            if plan.edits:
                yield entry, plan


def available_trials(save: recovery.Save) -> list[tuple[str, str]]:
    """Return only the methods applicable to this unmodified active snapshot."""
    if save.changes:
        return []
    return [(entry["id"], plan.method) for entry, plan in _trials(save)]


def apply_trial(save: recovery.Save, objective_id: str, method: str) -> list[str]:
    """Revalidate and apply one method in memory. The caller decides when to write."""
    recovery.require(not save.changes, "Use a fresh copy of the original ZIP for each trial")
    recovery.require(isinstance(objective_id, str) and isinstance(method, str), "Invalid trial")
    for entry, plan in _trials(save, objective_id):
        if plan.method == method:
            try:
                return plan.apply(save, entry["title"])
            except recovery.RecoveryError:
                raise
            except recovery.SAVE_ERRORS as exc:
                raise recovery.RecoveryError(recovery.describe_save_error(exc)) from exc
    raise recovery.RecoveryError("Trial unavailable for this active save")
