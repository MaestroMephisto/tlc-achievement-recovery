"""Desktop trial coverage, plus optional byte-for-byte parity with the browser."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from test_recovery import element, fixture, quest, write_fixture
import tlc_achievement_recovery as recovery
import tlc_trials
from tlc_objective_catalog import load_catalog
from tlc_trials import apply_trial, available_trials


ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
REAL = ROOT / "tests/fixtures/real/inputs/07_after_crab_potions.zip"
has_web = shutil.which("node") and (WEB / "node_modules/tsx").is_dir()

# Independent expected layouts for the same cases as web/tests/trials.test.ts.
BOSSES = {
    "king-of-kings", "snake-in-the-sand", "the-end-of-time", "time-served",
    "the-forest-trespasser", "the-storm-master", "fists-and-arrows", "the-white-lion",
}
LAYOUTS = {
    "a-warriors-end": (32, {15: "CHECK ARDASHIR DEATH", 8: "Achievement"}),
    "the-true-moon": (33, {27: "Check End Conv TOW", 29: "Achievement"}),
    "written-in-the-sand": (101, {25: "UI Notif Quest End", 30: "Achievement"}),
    "cyras-last-hope": (3, {1: "trophie"}),
    "spectre-of-the-seas": (3, {}),
    "deadly-trap": (5, {2: "Stat_DeadlyTrap_KillNMYInSpikes", 4: "Stat_DeadlyTrap_KillNMYInSpikes"}),
    "natural-resources": (5, {2: "Stats_ShinyRocks_CollectOre_End", 4: "Stats_ShinyRocks_CollectOre_Loop"}),
    "betrayal": (4, {2: "Achievement_Betrayal_KillNMYWithWarpedOne"}),
    "blessing-of-shamshir": (6, {2: "ActionStats_SharpTool"}),
    "charitable-soul": (13, {2: "Stats_CharitableSoul_CompleteEverySideQuest"}),
    "elixir-of-gods": (4, {2: "Stats_Soltice_HoamaFragments"}),
    "glory-of-faravahar": (4, {2: "Stats_Wisdom_TheNecklaceFullyUpgraded"}),
    "tools-of-a-prophet": (4, {2: "Stat_Scholar_CollectAllStoneOfKnowledge"}),
    "tree-of-life": (12, {2: "Stats_TreeOfLife_SomaHead"}),
    "warrior-within": (14, {2: "Stat_WarriorWithin_UsedAllZoneAbiliies", 9: "Focus Anti Air"}),
}
for boss in BOSSES:
    LAYOUTS[boss] = ({"fists-and-arrows": 12, "the-white-lion": 10}.get(boss, 4),
                     {1: "Boss Death", 2: "Achievement"})


def synthetic_quest(identifier):
    profile = next(o["profile"] for o in load_catalog()["objectives"] if o["id"] == identifier)
    record = profile["quest"]
    seq, names = LAYOUTS[identifier]
    steps = [element(i, names.get(i, "")) for i in range(seq + 1)]
    steps[-1]["m_elementName"] = "ContentSequenceOf_Test"
    if identifier == "warrior-within":
        for i in range(4, 14):
            steps[i]["m_elementName"] = names.get(i, f"Focus {i}")
    return quest(record.get("name", "Fixture"), steps,
                 m_GUID=record.get("guid", "7efa1c3aa35d06e4dadc41202128c94d"))


def dlc_quest(identifier):
    rules = json.loads((WEB / "src/dlc-layouts.json").read_text(encoding="utf-8"))
    layout = rules[identifier]
    guid = next(o["profile"]["quest"]["guid"] for o in load_catalog()["objectives"] if o["id"] == identifier)
    name = layout["quest"] or "Localized DLC quest"
    seq = layout["sequence"]
    parts = [element(i, layout["markers"].get(str(i), "")) for i in range(seq + 1)]
    parts[0]["m_elementName"] = name
    parts[seq]["m_elementName"] = "ContentSequenceOf_" + name
    return quest(name, parts, m_GUID=guid, m_isSilent=layout["silent"], m_isAnAchievement=layout["achievement"])


class TrialTests(unittest.TestCase):
    def test_dlc_ignores_base_game_only_rules(self):
        save = self.prepare(dlc_quest("total-recall"))
        with patch.dict(tlc_trials._DLC["total-recall"], boss=True, stat=-108326301):
            self.assertEqual(available_trials(save), [("total-recall", "replay")])

    def test_dlc_isolated_steps_and_rejections(self):
        cases = {
            "the-dead-die-twice": (30, 11, {"dlcAfterBoss": 12, "dlcQuestEnd": 16}),
            "total-recall": (20, 19, {"replay": 2}),
            "thoughtful-accessories": (7, 4, {"replay": 2}),
            "health-is-wealth": (8, 6, {"replay": 2}),
            "cut-the-power": (8, 5, {"dlcStep": 2}),
            "easy-come-easy-go": (4, 1, {"dlcStep": 2}),
            "two-birds-with-one-saw": (4, 1, {"replay": 2}),
        }
        for oid, (seq, condition, methods) in cases.items():
            q = dlc_quest(oid)
            before = recovery.quest_elements(q)
            self.assertEqual(available_trials(self.prepare(q)), [(oid, method) for method in methods])
            for method, target in methods.items():
                with self.subTest(objective=oid, method=method):
                    save = recovery.Save(self.source)
                    apply_trial(save, oid, method)
                    path = self.source.with_name(oid + method + ".zip")
                    save.write(path, emit=lambda line: None)
                    after = recovery.quest_elements(recovery.Save(path).quest_frame["m_Data"][0])
                    self.assertEqual({i for i in before if before[i] != after[i]}, {0, seq, target})
                    self.assertEqual(after[target]["m_currentState"], "DataNotLoaded")
                    self.assertEqual(after[condition], before[condition])
            self.assertFalse(available_trials(self.prepare(q, q)))
            before[condition]["m_currentState"] = "Started"
            invalid = self.prepare(q)
            self.assertFalse(available_trials(invalid))
            with self.assertRaises(recovery.RecoveryError):
                apply_trial(invalid, oid, next(iter(methods)))
            before[condition]["m_currentState"] = "Ended"
            before[next(iter(methods.values()))]["m_elementName"] = "Unexpected action"
            self.assertFalse(available_trials(self.prepare(q)))

    @unittest.skipUnless(has_web, "Install the web dependencies to compare trial output")
    def test_dlc_browser_parity(self):
        layouts = json.loads((WEB / "src/dlc-layouts.json").read_text(encoding="utf-8"))
        self.prepare(*(dlc_quest(key) for key in layouts))
        self.check_browser(self.source)

    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.source = Path(work.name) / "slot.zip"

    def prepare(self, *quests):
        data = fixture()
        quests_frame, stats = data["m_list"][0]["m_entities"][0]["m_frames"]
        quests_frame["m_Data"] = list(quests)
        stats["m_gameStatsSaves"].extend([
            {"m_hashCodeStatData": -108326301, "m_value": 5},
            {"m_hashCodeStatData": 374574128, "m_value": 6},
        ])
        write_fixture(self.source, data=data)
        return recovery.Save(self.source)

    def test_all_methods_create_distinct_valid_archives_from_original(self):
        self.assertEqual(len(LAYOUTS), 23)
        for identifier in LAYOUTS:
            with self.subTest(objective=identifier):
                initial = self.prepare(synthetic_quest(identifier))
                choices = available_trials(initial)
                self.assertEqual(len(choices), 3 if identifier in {"deadly-trap", "natural-resources"} else 2)
                outputs = set()
                for objective, method in choices:
                    self.assertEqual(objective, identifier)
                    save = recovery.Save(self.source)
                    self.assertTrue(apply_trial(save, objective, method))
                    output = self.source.with_name(f"{objective}-{method}.zip")
                    save.write(output, emit=lambda line: None)
                    result = recovery.Save(output)
                    self.assertEqual(result.js, save.js)
                    self.assertNotEqual(result.js, initial.js)
                    outputs.add(result.js)
                    steps = recovery.quest_elements(result.quest_frame["m_Data"][0])
                    self.assertEqual(steps[0]["m_currentState"], "Started")
                    if identifier in BOSSES:
                        self.assertEqual(steps[1], element(1, "Boss Death"))
                    if method == "surge":
                        self.assertEqual([i for i in range(4, 14) if steps[i]["m_currentState"] != "Ended"], [9])
                self.assertEqual(len(outputs), len(choices))
                self.assertEqual(self.source.read_bytes(), initial.snapshot)

    def test_refresh_preserves_partial_progress_and_rejects_stacked_changes(self):
        record = synthetic_quest("natural-resources")
        steps = record["m_questElementsFlatList"]
        steps[0]["m_currentState"] = steps[5]["m_currentState"] = "Started"
        steps[1].update(m_currentState="Started", m_waitForCondition=True, m_currentCount=2)
        steps[2]["m_currentState"] = "Unavailable"
        save = self.prepare(record)
        self.assertEqual(available_trials(save), [("natural-resources", "refresh")])
        with self.assertRaises(recovery.RecoveryError):
            apply_trial(save, "natural-resources", "counter")
        apply_trial(save, "natural-resources", "refresh")
        condition = save.quest_frame["m_Data"][0]["m_questElementsFlatList"][1]
        self.assertEqual(condition["m_currentCount"], 2)
        self.assertEqual(condition["m_currentState"], "DataNotLoaded")
        self.assertEqual(save.stat(374574128)["m_value"], 6)
        self.assertEqual(available_trials(save), [])
        with self.assertRaises(recovery.RecoveryError):
            apply_trial(save, "natural-resources", "refresh")

    def test_bad_or_ambiguous_records_do_not_enable_a_write(self):
        record = synthetic_quest("time-served")
        steps = record["m_questElementsFlatList"]
        self.assertFalse(available_trials(self.prepare(record, record)))
        for key, value in (("m_saveID", 1), ("m_elementName", "Other"), ("m_waitForCondition", 1)):
            with self.subTest(field=key):
                previous = steps[2][key]
                steps[2][key] = value
                save = self.prepare(record, synthetic_quest("king-of-kings"))
                self.assertEqual(available_trials(save), [("king-of-kings", "replay"), ("king-of-kings", "sequence")])
                with self.assertRaises(recovery.RecoveryError):
                    apply_trial(save, "time-served", "replay")
                self.assertFalse(save.changes)
                steps[2][key] = previous

    def check_browser(self, source):
        initial = recovery.Save(source)
        output = subprocess.run(
            ["node", "--import", "tsx", "tests/trial-parity.ts"], cwd=WEB,
            input=initial.js, capture_output=True, timeout=180, check=True,
        )
        results = json.loads(output.stdout)
        self.assertCountEqual(available_trials(initial), [(oid, method) for oid, method, _ in results])
        for oid, method, expected in results:
            with self.subTest(objective=oid, method=method):
                save = recovery.Save(source)
                apply_trial(save, oid, method)
                self.assertEqual(hashlib.sha256(save.js).hexdigest(), expected)

    @unittest.skipUnless(has_web, "Install the web dependencies to compare trial output")
    def test_synthetic_browser_parity(self):
        self.prepare(*(synthetic_quest(oid) for oid in LAYOUTS))
        self.check_browser(self.source)

    @unittest.skipUnless(has_web and REAL.is_file(), "Local real-save dataset and web dependencies required")
    def test_real_browser_parity(self):
        self.check_browser(REAL)
