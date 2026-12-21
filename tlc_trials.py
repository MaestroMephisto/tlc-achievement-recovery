"""Isolated desktop trials for base-game and DLC objectives, mirroring web/src/trials.ts."""
import copy
import json
from pathlib import Path
import re
from dataclasses import dataclass, field

import tlc_achievement_recovery as recovery
from tlc_objective_catalog import load_catalog


_RULES = Path(__file__).parent / "web/src"
_LAYOUTS = json.loads((_RULES / "base-layouts.json").read_text(encoding="utf-8"))
_DLC = json.loads((_RULES / "dlc-layouts.json").read_text(encoding="utf-8"))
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
            rows = [(i, steps[i]["m_elementName"], steps[i]["m_currentState"]) for i in sorted(targets)]
            report[entry["id"]] = rows if all(isinstance(s, str) and s for _, _, s in rows) else []
        except (KeyError, AttributeError, TypeError, recovery.RecoveryError):
            report[entry["id"]] = []
    return report


def _resolve(save, objective, layout):
    identifier = objective["id"]
    profile = objective["profile"]
    dlc = objective["category"] == "steam-dlc"
    sequence = layout["sequence"]
    warrior = identifier == "warrior-within"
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
        if (not isinstance(step.get("m_currentState"), str) or not step["m_currentState"]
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
    markers = layout["markers"] if dlc else layout.get("markers", {})
    if any(named(int(i)) != name for i, name in markers.items()):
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
        if (quest.get("m_isSilent") is not layout["silent"] or quest.get("m_isAnAchievement") is not layout["achievement"]
                or (layout["quest"] and quest.get("m_elementName") != layout["quest"])
                or named(sequence) != "ContentSequenceOf_" + named(0)):
            return []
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
        return [replay("replay" if layout["achievement"] else "dlcStep", 2)]

    tail = layout.get("tail")
    boss = layout.get("boss", False)
    visit = layout.get("visit", False)
    if not action or named(action) != layout["action"] or not conditions:
        return []
    if boss and (not re.search(r"\bdeath\b", str(named(conditions[0])), re.I | re.ASCII)
                 or (tail is None and quest.get("m_isSilent") is not True)):
        return []
    if warrior and not all(str(named(key)).startswith("Focus ") for key in conditions):
        return []
    if visit and (quest.get("m_isSilent") is not True
                  or quest.get("m_elementName") != profile["quest"]["name"]):
        return []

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

    stat_hash = layout.get("stat")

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
            plans = _resolve(save, entry, layouts[entry["id"]])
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
