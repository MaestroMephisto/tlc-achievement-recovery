import copy
import gzip
import json
import os
from pathlib import Path
import stat
import struct
import subprocess
import sys
import tempfile
import unittest
from unittest import mock
import warnings
import zipfile

import tlc_achievement_recovery as recovery


POINTER = "SaveSlot1/lastSavedFolder.txt"
ACTIVE = "SaveSlot1/Save_123/PopSaveGameSlot1Index0.AlkSave"
INACTIVE = "SaveSlot1/Save_100/other.AlkSave"
EXTRA = "SaveSlot1/Save_123/synthetic.txt"
SCRIPT = Path(recovery.__file__).resolve()


def element(index, name="Synthetic step", state="Ended"):
    return {
        "m_saveID": index, "m_elementName": name, "m_currentState": state,
        "m_waitForCondition": False, "m_logInfoState": "Ended", "m_currentCount": 0,
    }


def quest(name, elements, **extra):
    return {"m_elementName": name, "m_isSilent": True, "m_questElementsFlatList": elements, **extra}


def encounter(name):
    return quest(name, [
        element(0), element(9, "ContentSequenceOf_Synthetic"),
        element(1, "Synthetic death condition"), element(2), element(3), element(4), element(5),
    ])


def item(name, amount):
    return {"m_itemType": name, "m_itemAmount": amount}


def fixture():
    """Build records in memory. All framing bytes, values and companion files are fabricated."""
    quests, stats = [], []
    for name, end, stat_id, threshold in recovery.COUNTERS.values():
        quests.append(quest(name, [element(i) for i in range(end + 1)]))
        stats.append({"m_hashCodeStatData": stat_id, "m_value": threshold + 7})
    for name in (*recovery.BOSSES.values(), recovery.CRAB, recovery.LW_FOREST, *recovery.WARRIORS):
        quests.append(encounter(name))
    quests.append(quest(recovery.ATHRA, [element(0), element(1, "Focus Synthetic", "Started")]))
    quests.append(quest(recovery.LW_ALL, [element(i) for i in range(4)] + [
        element(4, "Check death all Lost Warrios"),
    ]))
    warriors = [element(i) for i in range(33)]
    warriors[4]["m_elementName"] = "Display UI"
    warriors[26]["m_elementName"] = "Check death 1 Lost Warrio / success"
    quests.append(quest("Synthetic localized quest", warriors, m_GUID=recovery.LW_GUID))
    player = {
        "m_playerUpgradeProgressionData": {"m_potionEffectUpgrades": 3, "synthetic": "caffè"},
        "m_playerInventoryProgressionData": {
            "m_newItems": [*recovery.POTIONS, *sorted(recovery.TAGS), "Synthetic"],
            "m_inventory": [item(name, 1) for name in (*recovery.POTIONS, *sorted(recovery.TAGS))]
            + [item("Crystal", 100), item("CollectorToken", 2)],
        },
    }
    vendor = {"m_items": [item(name, 0) for name in recovery.POTIONS]}
    levels = [
        {"m_sceneName": "GameManager", "m_entities": [{"m_frames": [
            {"@type": "Fixture.QuestSaveDataFrame", "m_Data": quests},
            {"@type": "Fixture.GameStatsDataFrame", "m_gameStatsSaves": stats},
        ]}]},
        {"m_sceneName": "EntitiesManager", "m_entities": [
            {"m_frames": [{"m_dataList": [{"m_progression": player}]}]},
            {"m_objectGUID": 2102073558, "m_frames": [{"m_dataList": [
                {}, {}, {"m_inventoryStateInfoData": vendor},
            ]}]},
        ]},
    ]
    for scene, object_id in recovery.SPAWNERS.values():
        wave = {
            "@type": "Fixture.WaveSpawner", "m_IsWaveCleared": True,
            "m_CurrentSpawnCount": 1, "m_MaxUnitsAlivePossible": 1, "m_unitsData": [],
            "m_availableSpawnIndexes": [], "m_indicesToSpawn": [],
            "m_CurrentUnitsAliveCount": 0, "m_CurrentSpawnIndex": 0,
            "m_RespawnPossibleTime": 0, "m_LastTimeStamp": 0,
            "m_InitialDelayDone": True, "m_WaitRespawnPossible": False, "m_isFinished": True,
        }
        levels.append({"m_sceneName": scene, "m_entities": [
            {"m_objectGUID": object_id, "m_frames": [{"m_dataList": [
                {}, {"@type": "Fixture.GameplayElementActionSaveData", "m_isComplete": True, "m_data": [wave]},
                {"@type": "Fixture.GPEActivationSaveData", "m_isActive": False, "m_isComplete": True},
            ]}]},
        ]})
    return {"m_list": levels, "unrelated": "Synthetic root record"}


def incompatible_layouts():
    for fix, name, action in (("maneater", recovery.BOSSES["maneater"], 2),
                              ("honorable-end", recovery.LW_FOREST, 4)):
        data = fixture()
        quests = data["m_list"][0]["m_entities"][0]["m_frames"][0]["m_Data"]
        steps = next(q for q in quests if q["m_elementName"] == name)["m_questElementsFlatList"]
        steps.remove(next(step for step in steps if step["m_saveID"] == action))
        steps[1]["m_saveID"] = action
        yield "container-" + fix, fix, "Missing action", data

    for label, item, value, fix in (
        ("currency", "Crystal", True, "mixologist"),
        ("token", "CollectorToken", False, "mixologist"),
        ("purchase", recovery.POTIONS[0], True, "mixologist"),
        ("stock", recovery.POTIONS[0], False, "mixologist"),
        ("insignia", min(recovery.TAGS), True, "honorable-end"),
    ):
        data = fixture()
        player, mage = data["m_list"][1]["m_entities"]
        if label == "stock":
            items = mage["m_frames"][0]["m_dataList"][2]["m_inventoryStateInfoData"]["m_items"]
        else:
            progression = player["m_frames"][0]["m_dataList"][0]["m_progression"]
            items = progression["m_playerInventoryProgressionData"]["m_inventory"]
        next(row for row in items if row["m_itemType"] == item)["m_itemAmount"] = value
        yield "boolean-" + label, fix, "Expected a numeric save value", data

    def crab_fixture():
        data = fixture()
        return data, data["m_list"][2]["m_entities"][0]["m_frames"]

    data = fixture()
    air = data["m_list"][0]["m_entities"][0]["m_frames"][0]["m_Data"][0]
    air["m_questElementsFlatList"][0].pop("m_logInfoState")
    air["m_questElementsFlatList"][0].pop("m_waitForCondition")
    yield "quest", "air-dancer", "Unexpected quest element layout", data

    data, frames = crab_fixture()
    frames[0]["m_dataList"][2] = {"@type": "Fixture.OtherComponent"}
    yield "activation", "silver-claw", "Unexpected spawner activation layout", data

    data, frames = crab_fixture()
    frames[0]["m_dataList"][1]["m_data"][0].pop("m_InitialDelayDone")
    yield "wave", "silver-claw", "Unexpected wave spawner fields", data

    data, frames = crab_fixture()
    frames.clear()
    yield "frame", "silver-claw", "Unexpected spawner frame layout", data

    data, frames = crab_fixture()
    frames[0]["m_dataList"][1] = None
    yield "wave-component", "silver-claw", "Unexpected spawner wave component layout", data

    data, frames = crab_fixture()
    frames[0]["m_dataList"][1]["m_data"] = []
    yield "wave-data", "silver-claw", "Unexpected spawner wave data layout", data

    data, frames = crab_fixture()
    frames[0]["m_dataList"].pop()
    yield "missing-activation", "silver-claw", "Unexpected spawner activation layout", data

    for field, value in (("m_CurrentSpawnCount", True), ("m_MaxUnitsAlivePossible", True),
                         ("m_IsWaveCleared", 1), ("m_unitsData", {})):
        data, frames = crab_fixture()
        frames[0]["m_dataList"][1]["m_data"][0][field] = value
        yield field, "silver-claw", "CIT_DEP02_05_crabboss_Design is not a recorded one-enemy victory", data


def blob(data=None, *, json_bytes=None):
    if json_bytes is None:
        json_bytes = json.dumps(data, ensure_ascii=True, separators=(",", ":")).encode("ascii")
    raw = b"S" * 17 + struct.pack("<I", len(json_bytes)) + json_bytes
    compressed = gzip.compress(raw, mtime=123)
    return b"H" * 1058 + struct.pack("<QQ", len(raw), len(compressed)) + compressed


def write_fixture(path, *, data=None, active_blob=None, extra=(), pointer=b"123\n"):
    if active_blob is None:
        active_blob = blob(fixture() if data is None else data)
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.comment = b"Synthetic fixture"
        archive.writestr("SaveSlot1/", b"")
        archive.writestr(POINTER, pointer)
        archive.writestr(ACTIVE, active_blob)
        archive.writestr(INACTIVE, b"Synthetic historical entry")
        archive.writestr(EXTRA, b"Synthetic companion entry")
        for name, contents in extra:
            archive.writestr(name, contents)


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.source = self.root / "source.zip"
        self.output = self.root / "output.zip"
        write_fixture(self.source)

    def cli(self, *args):
        # A CPython audit hook also catches socket use through standard library clients.
        runner = """
import runpy, sys
def deny_network(event, args):
    if event.startswith("socket."):
        raise AssertionError(f"Network operation detected: {event}")
sys.addaudithook(deny_network)
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0], run_name="__main__")
"""
        return subprocess.run(
            [sys.executable, "-B", "-c", runner, str(SCRIPT), *map(str, args)],
            capture_output=True, text=True, timeout=30,
        )

    def run_repair(self, *fixes, output=None):
        return self.cli(
            "repair", self.source, self.output if output is None else output,
            "--fix", *fixes, "--confirm-earned",
        )

    def assert_rejected(self, result, message):
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertIn(message, result.stderr)
        self.assertNotIn("Traceback", result.stderr)
        self.assertFalse(self.output.exists())

    def test_inspect_is_read_only_under_network_audit(self):
        original = self.source.read_bytes()
        result = self.cli("inspect", self.source)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("stat=37/30", result.stdout)
        self.assertIn("Focus Synthetic", result.stdout)
        self.assertEqual(self.source.read_bytes(), original)
        self.assertEqual(list(self.root.iterdir()), [self.source])

    def test_each_repair_changes_only_the_active_save(self):
        original = self.source.read_bytes()
        for fix in recovery.FIXES:
            with self.subTest(fix=fix):
                output = self.root / f"{fix}.zip"
                result = self.run_repair(fix, output=output)
                self.assertEqual(result.returncode, 0, result.stderr)
                with zipfile.ZipFile(self.source) as before, zipfile.ZipFile(output) as after:
                    self.assertIsNone(after.testzip())
                    self.assertEqual(before.namelist(), after.namelist())
                    self.assertEqual(before.comment, after.comment)
                    self.assertEqual([n for n in before.namelist() if before.read(n) != after.read(n)],
                                     [ACTIVE])
                    self.assertEqual(before.read(ACTIVE)[:1058], after.read(ACTIVE)[:1058])
                    self.assertEqual(before.read(ACTIVE)[1074:1084], after.read(ACTIVE)[1074:1084])
        self.assertEqual(self.source.read_bytes(), original)

    def test_counter_replays(self):
        result = self.run_repair("air-dancer", "shock-trooper", "crystals")
        self.assertEqual(result.returncode, 0, result.stderr)
        repaired = recovery.Save(self.output)
        for fix, expected in (("air-dancer", 29), ("shock-trooper", 19), ("crystals", 9999)):
            name, final_id, stat_id, _ = recovery.COUNTERS[fix]
            conditions = repaired.elements(name)
            self.assertEqual(repaired.stat(stat_id)["m_value"], expected)
            self.assertEqual(conditions[1]["m_currentCount"], expected)
            self.assertEqual(conditions[1]["m_currentState"], "Started")
            self.assertTrue(conditions[final_id]["m_waitForCondition"])
            self.assertEqual(conditions[2]["m_currentState"], "Unavailable")

    def test_boss_replays_preserve_evidence_of_death(self):
        result = self.run_repair("maneater", "parallel-universe")
        self.assertEqual(result.returncode, 0, result.stderr)
        repaired = recovery.Save(self.output)
        for name in recovery.BOSSES.values():
            steps = repaired.elements(name)
            self.assertEqual(steps[0]["m_currentState"], "Started")
            self.assertEqual(steps[1]["m_currentState"], "Ended")
            self.assertEqual(steps[2]["m_currentState"], "DataNotLoaded")
            self.assertEqual(steps[3]["m_currentState"], "Unavailable")

    def test_crab_and_warriors_restore_encounters(self):
        result = self.run_repair("silver-claw", "honorable-end")
        self.assertEqual(result.returncode, 0, result.stderr)
        save = recovery.Save(self.output)
        for key in ("crab", "depths", "tower"):
            wave = save.spawner(key)
            self.assertFalse(wave["m_IsWaveCleared"])
            self.assertEqual(wave["m_CurrentSpawnCount"], 0)
            self.assertEqual(wave["m_indicesToSpawn"], [0])
        self.assertTrue(save.elements(recovery.CRAB)[1]["m_waitForCondition"])
        self.assertEqual(save.elements(recovery.LW)[5]["m_currentState"], "DataNotLoaded")
        self.assertEqual(save.elements(recovery.LW)[4]["m_currentState"], "Ended")
        self.assertEqual(save.elements(recovery.LW_FOREST)[4]["m_currentState"], "DataNotLoaded")
        inventory = save.player["m_playerInventoryProgressionData"]
        counts = {entry["m_itemType"]: entry["m_itemAmount"] for entry in inventory["m_inventory"]}
        self.assertEqual({name: counts[name] for name in recovery.TAGS},
                         dict.fromkeys(recovery.TAGS, 0))
        self.assertTrue(recovery.TAGS.isdisjoint(inventory["m_newItems"]))

    def test_repairs_lost_warriors_with_ascii_escaped_localized_name(self):
        self.assert_localized_quest_round_trip(ensure_ascii=True, token=br"Les guerriers \u00e9gar\u00e9s")

    def test_repairs_lost_warriors_with_literal_utf8_localized_name(self):
        self.assert_localized_quest_round_trip(ensure_ascii=False, token="Les guerriers égarés".encode("utf-8"))

    def assert_localized_quest_round_trip(self, *, ensure_ascii, token):
        data = fixture()
        quests = data["m_list"][0]["m_entities"][0]["m_frames"][0]["m_Data"]
        lost = next(quest for quest in quests if quest.get("m_GUID") == recovery.LW_GUID)
        name = "Les guerriers égarés"
        lost["m_elementName"] = name
        encoded = json.dumps(data, ensure_ascii=ensure_ascii, separators=(",", ":")).encode("utf-8")
        self.assertIn(token, encoded)
        write_fixture(self.source, active_blob=blob(json_bytes=encoded))
        original = self.source.read_bytes()

        result = self.run_repair("honorable-end")

        self.assertEqual(result.returncode, 0, result.stderr)
        repaired = recovery.Save(self.output)
        self.assertEqual(repaired.quest(recovery.LW)["m_elementName"], name)
        self.assertEqual(repaired.elements(recovery.LW)[5]["m_currentState"], "DataNotLoaded")
        self.assertIn(token, repaired.js)
        self.assertEqual(self.source.read_bytes(), original)

    def test_potions_restore_vendor_stock_and_exact_refund(self):
        result = self.run_repair("mixologist")
        self.assertEqual(result.returncode, 0, result.stderr)
        save = recovery.Save(self.output)
        self.assertEqual(save.player["m_playerUpgradeProgressionData"]["m_potionEffectUpgrades"], 0)
        player = save.player["m_playerInventoryProgressionData"]
        counts = {entry["m_itemType"]: entry["m_itemAmount"] for entry in player["m_inventory"]}
        self.assertEqual([counts[name] for name in recovery.POTIONS], [0, 0, 0])
        self.assertEqual((counts["Crystal"], counts["CollectorToken"]), (2050, 3))
        self.assertTrue(set(recovery.POTIONS).isdisjoint(player["m_newItems"]))
        mage = save.levels[1]["m_entities"][1]
        stock = mage["m_frames"][0]["m_dataList"][2]["m_inventoryStateInfoData"]["m_items"]
        self.assertEqual(stock, [item(name, 1) for name in recovery.POTIONS])

    def test_requires_confirmation_and_distinct_repairs(self):
        result = self.cli("repair", self.source, self.output, "--fix", "air-dancer")
        self.assert_rejected(result, "--confirm-earned")
        self.assert_rejected(self.run_repair("air-dancer", "air-dancer"), "Duplicate repair")

    def test_guard_rejects_below_threshold_without_publishing_earlier_repair(self):
        data = fixture()
        stats = data["m_list"][0]["m_entities"][0]["m_frames"][1]["m_gameStatsSaves"]
        stats[1]["m_value"] = 19
        write_fixture(self.source, data=data)
        original = self.source.read_bytes()
        self.assert_rejected(self.run_repair("air-dancer", "shock-trooper"), "below earned threshold")
        self.assertEqual(self.source.read_bytes(), original)

    def test_rejects_duplicate_quest_ids(self):
        data = fixture()
        air = data["m_list"][0]["m_entities"][0]["m_frames"][0]["m_Data"][0]
        air["m_questElementsFlatList"].append(copy.deepcopy(air["m_questElementsFlatList"][1]))
        write_fixture(self.source, data=data)
        self.assert_rejected(self.run_repair("air-dancer"), "duplicate quest element ID")

    def test_rejects_incompatible_repair_record_layouts(self):
        for case, fix, reason, data in incompatible_layouts():
            with self.subTest(case=case):
                write_fixture(self.source, data=data)
                original = self.source.read_bytes()
                output = self.root / f"{case}.zip"
                self.assert_rejected(self.run_repair(fix, output=output), reason)
                self.assertFalse(output.exists())
                self.assertEqual(self.source.read_bytes(), original)

    def test_rejects_duplicate_json_keys(self):
        write_fixture(self.source, active_blob=blob(json_bytes=b'{"m_list":[],"m_list":[]}'))
        self.assert_rejected(self.cli("inspect", self.source), "Duplicate JSON object key")

    def test_rejects_unknown_truncated_oversized_and_concatenated_gzip(self):
        normal = blob(fixture())
        corrupted = bytearray(normal)
        corrupted[-8] ^= 0x80
        flagged = bytearray(normal)
        flagged[1077] = 4
        concatenated = normal[1074:] + gzip.compress(b"", mtime=0)
        for invalid in (
            normal[:1080], corrupted, flagged,
            normal[:1058] + struct.pack("<Q", recovery.MAX_SAVE_BYTES + 1) + normal[1066:],
            normal[:1066] + struct.pack("<Q", len(concatenated)) + concatenated,
        ):
            with self.subTest(size=len(invalid)):
                write_fixture(self.source, active_blob=invalid)
                self.assert_rejected(self.run_repair("air-dancer"), "STOP:")

    def test_rejects_unsafe_paths_and_member_types(self):
        link = zipfile.ZipInfo("shortcut")
        link.create_system = 3
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        for name in (
            "../escape", "/absolute", "a~b", "a:NUL", "a/CON.txt", "a/trailing.", "a//b",
            "saveslot1/twin.txt", EXTRA, EXTRA + "/file", link,
        ):
            with self.subTest(name=name), warnings.catch_warnings():
                warnings.filterwarnings("ignore", message="Duplicate name:", category=UserWarning)
                write_fixture(self.source, extra=[(name, b"synthetic")])
                if name == "a~b":
                    # zipfile normalizes backslashes when it creates a ZIP on Windows.
                    self.source.write_bytes(self.source.read_bytes().replace(b"a~b", b"a\\b"))
                message = "ZIP uses backslashes as path separators" if name == "a~b" else "STOP:"
                self.assert_rejected(self.run_repair("air-dancer"), message)

    def test_rejects_ambiguous_pointer_and_large_member(self):
        write_fixture(self.source, extra=[("SaveSlot2/lastSavedFolder.txt", b"123")])
        self.assert_rejected(self.cli("inspect", self.source), "exactly one SaveSlot pointer")
        write_fixture(self.source, pointer=b"1" * (recovery.MAX_POINTER_BYTES + 1))
        self.assert_rejected(self.cli("inspect", self.source), "pointer too large")
        write_fixture(self.source)
        with mock.patch.object(recovery, "MAX_EXPANDED_ZIP_BYTES", 10):
            with self.assertRaisesRegex(recovery.RecoveryError, "Expanded ZIP too large"):
                recovery.Save(self.source)

    def test_refuses_input_existing_output_and_input_hard_link(self):
        original = self.source.read_bytes()
        result = self.run_repair("air-dancer", output=self.source)
        self.assert_rejected(result, "NEW path")
        alias = self.root / "alias.zip"
        os.link(self.source, alias)
        self.assert_rejected(self.run_repair("air-dancer", output=alias), "NEW path")
        self.assertEqual(alias.read_bytes(), original)
        self.output.write_bytes(b"existing file")
        result = self.run_repair("air-dancer")
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertIn("NEW path", result.stderr)
        self.assertEqual(self.output.read_bytes(), b"existing file")
        self.assertEqual(self.source.read_bytes(), original)

    def test_output_race_preserves_competing_file_and_cleans_stage(self):
        save = recovery.Save(self.source)
        save.repair("air-dancer")
        original = self.source.read_bytes()
        real_link = os.link

        def claim_destination(staged, output):
            output.write_bytes(b"competing writer")
            real_link(staged, output)

        with mock.patch.object(recovery.os, "link", side_effect=claim_destination):
            with self.assertRaisesRegex(recovery.RecoveryError, "NEW path"):
                save.write(self.output)
        self.assertEqual(self.output.read_bytes(), b"competing writer")
        self.assertEqual(self.source.read_bytes(), original)
        self.assertEqual(set(self.root.iterdir()), {self.source, self.output})

    def test_rejects_input_changed_after_inspection(self):
        save = recovery.Save(self.source)
        save.repair("air-dancer")
        replacement = b"synthetic replacement"
        self.source.write_bytes(replacement)
        with self.assertRaisesRegex(recovery.RecoveryError, "Input changed unexpectedly"):
            save.write(self.output)
        self.assertFalse(self.output.exists())
        self.assertEqual(list(self.root.iterdir()), [self.source])
        self.assertEqual(self.source.read_bytes(), replacement)

    def test_clean_stop_on_corrupted_companion_member(self):
        with zipfile.ZipFile(self.source, "a", compression=zipfile.ZIP_STORED) as archive:
            archive.writestr("check.txt", b"unique synthetic fragment")
        self.source.write_bytes(self.source.read_bytes().replace(
            b"unique synthetic fragment", b"broken synthetic fragment",
        ))
        self.assert_rejected(self.run_repair("air-dancer"), "CRC")
        self.assertEqual(list(self.root.iterdir()), [self.source])

    def test_link_failure_leaves_no_output(self):
        save = recovery.Save(self.source)
        save.repair("air-dancer")
        with mock.patch.object(recovery.os, "link", side_effect=OSError("unsupported")):
            with self.assertRaisesRegex(recovery.RecoveryError, "supporting hard links"):
                save.write(self.output)
        self.assertEqual(list(self.root.iterdir()), [self.source])

    def test_cleanup_failure_warns_after_successful_publication(self):
        save = recovery.Save(self.source)
        save.repair("air-dancer")
        stage = tempfile.TemporaryDirectory(dir=self.root)
        self.addCleanup(stage.cleanup)
        blocked = mock.Mock()
        blocked.name = stage.name
        blocked.cleanup.side_effect = PermissionError("locked")
        lines = []
        with mock.patch.object(recovery.tempfile, "TemporaryDirectory", return_value=blocked):
            save.write(self.output, emit=lines.append)
        self.assertTrue(any("WARNING:" in line and stage.name in line for line in lines))
        self.assertTrue(any("Verified disposable test archive" in line for line in lines))
        with zipfile.ZipFile(self.output) as repaired:
            self.assertIsNone(repaired.testzip())

    def test_rewritten_entry_drops_stale_zip64_sizes_only(self):
        annotated = self.root / "annotated.zip"
        preserved_extra = struct.pack("<HH3s", 0xCAFE, 3, b"tag")
        with zipfile.ZipFile(self.source) as original, zipfile.ZipFile(annotated, "w") as archive:
            for info in original.infolist():
                member = copy.copy(info)
                zip64_extra = struct.pack("<HHQQ", 1, 16, info.file_size, info.compress_size)
                if info.filename in (ACTIVE, EXTRA):
                    member.extra = preserved_extra + zip64_extra
                archive.writestr(member, original.read(info))
        recovery.repair_archive(annotated, self.output, ["air-dancer"], confirm_earned=True, emit=lambda line: None)
        with zipfile.ZipFile(annotated) as original, zipfile.ZipFile(self.output) as repaired:
            self.assertEqual(repaired.getinfo(ACTIVE).extra, preserved_extra)
            self.assertEqual(repaired.getinfo(EXTRA).extra, original.getinfo(EXTRA).extra)

    def test_inspect_continues_when_potion_efficiency_is_missing(self):
        data = fixture()
        progression = data["m_list"][1]["m_entities"][0]["m_frames"][0]["m_dataList"][0]["m_progression"]
        progression["m_playerUpgradeProgressionData"].pop("m_potionEffectUpgrades")
        write_fixture(self.source, data=data)
        result = self.cli("inspect", self.source)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("unavailable: Missing required save field or record: m_potionEffectUpgrades", result.stdout)
        self.assertIn("Warrior Within: non-ended Athra conditions", result.stdout)


if __name__ == "__main__":
    unittest.main()
