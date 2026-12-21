#!/usr/bin/env python3
"""Opt-in validation and report of the objective catalog. It never opens a save.

The web app and this adapter share web/src/objectives.json. Run from a source checkout.
"""
import re
import sys
from pathlib import Path

from tlc_achievement_recovery import FIXES, RecoveryError, decode_json, require

CATALOG_PATH = Path(__file__).resolve().parent / "web" / "src" / "objectives.json"
CATEGORIES = ("steam-base", "steam-dlc", "ubisoft-core")
COVERAGE = ("supported", "experimental", "unknown")
NEXT_STEPS = ("see-card", "verify-in-game", "isolated-kill", "no-mapping", "insufficient-evidence",
              "dlc-observe", "dlc-memory")
ROLES = ("condition", "action", "conversation")
SOURCES = ("player-playthrough", "structural-zip-check")
OUTCOMES = ("succeeded", "failed", "not-tested-in-game")


def _object(value, label):
    require(isinstance(value, dict), f"Expected {label}")
    return value


def _list(value, label):
    require(isinstance(value, list), f"Expected {label}")
    return value


def _text(value, label):
    require(isinstance(value, str) and value, f"Expected {label}")
    return value


def _member(value, allowed, label):
    require(isinstance(value, str) and value in allowed, f"Unsupported {label}")


def _unique_id(value, seen):
    identifier = _text(value, "catalog ID")
    require(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", identifier) and identifier not in seen,
            f"Invalid or duplicate catalog ID: {identifier}")
    seen.add(identifier)
    return identifier


def _profile(value, rejected):
    profile = _object(value, "objective profile")
    if profile.get("kind") == "unmapped":
        require(len(profile) == 1, "An unmapped profile cannot name save records")
        return
    quest = _object(profile.get("quest"), "profile quest")
    if profile.get("kind") == "steps":
        require(re.fullmatch(r"[0-9a-f]{32}", _text(quest.get("guid"), "quest GUID")), "Invalid quest GUID")
        ids = set()
        for item in _list(profile.get("steps"), "profile steps"):
            step = _object(item, "profile step")
            number = step.get("id")
            require(type(number) is int and 0 <= number <= 2**53 - 1 and number not in ids,
                    "Invalid or duplicate profile step")
            ids.add(number)
            _member(step.get("role"), ROLES, "step role")
        require(ids, "A step profile needs at least one step")
    else:
        require(profile.get("kind") == "name-prefix", "Unsupported profile kind")
        _text(quest.get("name"), "quest name")
        _text(profile.get("prefix"), "step prefix")
    name = str(quest.get("name", "")).lower()
    require(all(signal.lower() not in name for signal in rejected), "A profile uses a rejected signal")


def validate_catalog(catalog):
    root = _object(catalog, "catalog")
    require(type(root.get("schemaVersion")) is int and root["schemaVersion"] == 1,
            "Unsupported catalog schema version")
    scope = _object(root.get("scope"), "catalog scope")
    included = _list(scope.get("included"), "included categories")
    require(len(included) == len(CATEGORIES) and all(category in included for category in CATEGORIES),
            "Catalog scope does not match the objective categories")
    for category in _list(scope.get("excluded"), "excluded categories"):
        _text(category, "excluded category")
    _text(scope.get("note"), "scope note")
    dataset = _object(root.get("evidenceDataset"), "evidence dataset")
    _text(dataset.get("origin"), "evidence origin")
    _text(dataset.get("level"), "evidence level")
    _text(dataset.get("note"), "evidence note")
    require(type(dataset.get("independentReplication")) is bool, "Expected replication status")

    objectives, repairs = set(), set()
    for item in _list(root.get("objectives"), "catalog objectives"):
        objective = _object(item, "catalog objective")
        identifier = _unique_id(objective.get("id"), objectives)
        _text(objective.get("title"), "objective title")
        _member(objective.get("category"), CATEGORIES, "objective category")
        _member(objective.get("coverage"), COVERAGE, "coverage")
        _member(objective.get("nextStep"), NEXT_STEPS, "next step")
        require(objective["coverage"] != "supported" or "repairId" in objective,
                "A supported objective needs a repair")
        if "repairId" in objective:
            require(objective["coverage"] == "supported" and objective["repairId"] == identifier,
                    "Only a supported objective may reference its own repair")
            repairs.add(identifier)
        rejected = [_text(_object(entry, "rejected signal").get("signal"), "rejected signal")
                    for entry in _list(objective.get("rejectedSignals", []), "rejected signals")]
        if "profile" in objective:
            _profile(objective["profile"], rejected)
            require(objective["coverage"] != "unknown" or objective["profile"]["kind"] == "unmapped",
                    "An unknown objective cannot have a save mapping")
    require(repairs == set(FIXES), "Catalog repair references do not match the available repairs")

    evidence = set()
    for item in _list(root.get("evidence"), "catalog evidence"):
        entry = _object(item, "evidence entry")
        _unique_id(entry.get("id"), evidence)
        require(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", _text(entry.get("trialId"), "trial ID")),
                "Invalid trial ID")
        require(_text(entry.get("objectiveId"), "evidence target") in objectives,
                "Evidence targets a missing objective")
        _member(entry.get("sourceType"), SOURCES, "evidence source")
        _member(entry.get("outcome"), OUTCOMES, "evidence outcome")
        require(entry["sourceType"] != "structural-zip-check" or entry["outcome"] == "not-tested-in-game",
                "A structural check cannot record an in-game result")
        _text(entry.get("observation"), "evidence observation")
    return root


def load_catalog(path=CATALOG_PATH):
    return validate_catalog(decode_json(Path(path).read_bytes()))


def report(catalog, emit=print):
    emit(catalog["scope"]["note"])
    emit("Coverage describes the evidence available for each objective. Platform award status is unknown.")
    for category in CATEGORIES:
        entries = [item for item in catalog["objectives"] if item["category"] == category]
        emit(f"\n{category}: {len(entries)}")
        for item in entries:
            emit(f"  {item['id']:24} {item['coverage']:13} {item['title']}")


def main():
    try:
        report(load_catalog())
    except (RecoveryError, OSError, ValueError, KeyError, TypeError) as exc:
        print("STOP:", exc, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
