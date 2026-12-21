"""Compare both engines on synthetic saves and optional private local fixtures."""

import contextlib
import gzip
import hashlib
import io
import json
import struct
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import tlc_achievement_recovery as reference
from test_recovery import blob, fixture, incompatible_layouts, write_fixture


FIXTURES = ROOT / "tests" / "fixtures" / "real"
MANIFEST = FIXTURES / "manifest.json"
requires_real_saves = unittest.skipUnless(MANIFEST.is_file(), "Local real-save dataset is unavailable")


def sha256(contents):
    return hashlib.sha256(contents).hexdigest()


def web_jobs(directory, inputs):
    jobs = []
    for spec in inputs:
        jobs.append({key: str(value) if isinstance(value, Path) else value for key, value in spec.items()})
    command = directory / "jobs.json"
    command.write_text(json.dumps(jobs), encoding="utf-8")
    result = subprocess.run(
        ["node", "--import", "tsx", "tests/regression-runner.ts", str(command)],
        cwd=ROOT / "web", capture_output=True, text=True, timeout=180, encoding="utf-8",
    )
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or "TypeScript regression runner failed")
    return json.loads(result.stdout)


def run_repairs(source, target, fixes):
    with contextlib.redirect_stdout(io.StringIO()):
        reference.repair_archive(source, target, fixes, confirm_earned=True)


class WebRegressionTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.work = Path(work.name)

    def assert_parity(self, source, python_output, web_output):
        py = reference.Save(python_output)
        js = reference.Save(web_output)
        self.assertEqual(py.name, js.name)
        self.assertTrue(py.raw == js.raw, "Decompressed bytes differ between Python and TypeScript")
        for output in (python_output, web_output):
            with zipfile.ZipFile(source) as original, zipfile.ZipFile(output) as repaired:
                self.assertIsNone(repaired.testzip())
                self.assertEqual(original.namelist(), repaired.namelist())
                self.assertEqual(original.comment, repaired.comment)
                self.assertEqual(
                    [name for name in original.namelist() if original.read(name) != repaired.read(name)], [py.name],
                )
                self.assertEqual(original.read(py.name)[:1058], repaired.read(py.name)[:1058])
                self.assertEqual(original.read(py.name)[1074:1084], repaired.read(py.name)[1074:1084])
        return py

    @requires_real_saves
    def test_manifest_and_all_snapshots_decode_in_both_engines(self):
        fixtures = json.loads(MANIFEST.read_text(encoding="utf-8"))["fixtures"]
        self.assertEqual(len(fixtures), 16)
        actual = {name.relative_to(FIXTURES).as_posix() for name in FIXTURES.rglob("*") if name.is_file()}
        self.assertEqual(actual, set(fixtures) | {"manifest.json", "README.md"})
        jobs = []
        expected = []
        total_snapshots = 0
        for name, metadata in fixtures.items():
            path = FIXTURES / name
            with self.subTest(fixture=name):
                self.assertEqual(sha256(path.read_bytes()), metadata["zip_sha256"])
                save = reference.Save(path)
                self.assertEqual(save.name, metadata["active_entry"])
                self.assertEqual(sha256(save.blob), metadata["active_alksave_sha256"])
                with zipfile.ZipFile(path) as archive:
                    self.assertIsNone(archive.testzip())
                    names = archive.namelist()
                    pointer, = [name for name in names if name.endswith("/lastSavedFolder.txt")]
                    self.assertEqual(sha256(archive.read(pointer)), metadata["pointer_sha256"])
                    timestamps = set()
                    for entry in names:
                        if entry.endswith(".AlkSave"):
                            raw = reference.unpack_save(archive.read(entry))
                            self.assertIsInstance(reference.decode_json(raw[21:]), dict)
                            timestamps.add(entry.split("/")[-2][5:])
                    self.assertEqual(len(timestamps), metadata["snapshot_count"])
                total_snapshots += len(timestamps)
                jobs.append({"kind": "decode", "source": path})
                expected.append((archive_timestamp(save.name), timestamps))
        self.assertEqual(total_snapshots, 18)
        replies = web_jobs(self.work, jobs)
        self.assertEqual(len(replies), len(expected))
        for value, (active, timestamps) in zip(replies, expected):
            self.assertTrue(value["ok"], value.get("error"))
            self.assertEqual(value["active"], active)
            self.assertEqual(set(value["snapshots"]), timestamps)

    @requires_real_saves
    def test_successful_repairs_and_historical_record_evidence(self):
        cases = {
            "crystals": ("inputs/00_initial.zip", ["crystals"]),
            "combat": ("inputs/04_after_crystals_success.zip", ["air-dancer", "shock-trooper"]),
            "bosses": ("inputs/05_after_combat_success.zip", ["maneater", "parallel-universe"]),
            "core": ("inputs/05_after_combat_success.zip", ["silver-claw", "mixologist"]),
            "warriors": ("inputs/07_after_crab_potions.zip", ["honorable-end"]),
            "combined": ("inputs/07_after_crab_potions.zip", reference.FIXES),
        }
        jobs, generated = [], {}
        for label, (name, fixes) in cases.items():
            source = FIXTURES / name
            original_hash = sha256(source.read_bytes())
            py = self.work / f"{label}-py.zip"
            js = self.work / f"{label}-ts.zip"
            run_repairs(source, py, fixes)
            jobs.append({"kind": "repair", "source": source, "output": js, "fixes": fixes})
            generated[label] = (source, py, js, original_hash)
        results = web_jobs(self.work, jobs)
        repaired = {}
        self.assertEqual(len(results), len(generated))
        for (label, (source, py, js, original_hash)), value in zip(generated.items(), results):
            with self.subTest(scenario=label):
                self.assertTrue(value["ok"], value.get("error"))
                repaired[label] = self.assert_parity(source, py, js)
                self.assertEqual(sha256(source.read_bytes()), original_hash)

        for label, manual in (("combat", "04_combat_success"), ("warriors", "07_honorable_end_success")):
            historical = reference.Save(FIXTURES / "historical_tests" / f"{manual}.zip")
            self.assertTrue(repaired[label].data == historical.data, label + " differs from the manual repair")
        bosses = reference.Save(FIXTURES / "historical_tests/05_boss_replay_mixed.zip")
        for name in reference.BOSSES.values():
            self.assertTrue(repaired["bosses"].quest(name) == bosses.quest(name), "Boss quest differs")
        core = reference.Save(FIXTURES / "historical_tests/06_crab_potions_mixed.zip")
        self.assertTrue(repaired["core"].quest(reference.CRAB) == core.quest(reference.CRAB))
        self.assertTrue(repaired["core"].spawner("crab") == core.spawner("crab"))
        for name in ("Crystal", "CollectorToken", *reference.POTIONS):
            self.assertEqual(inventory_amount(repaired["core"], name), inventory_amount(core, name))
        self.assertEqual(
            repaired["core"].player["m_playerUpgradeProgressionData"]["m_potionEffectUpgrades"],
            core.player["m_playerUpgradeProgressionData"]["m_potionEffectUpgrades"],
        )
        self.assertEqual(potion_stock(repaired["core"]), potion_stock(core))
        crystal_history = reference.Save(FIXTURES / "historical_tests/03_crystals_success.zip")
        for save in repaired["crystals"], crystal_history:
            name, _, stat_id, target = reference.COUNTERS["crystals"]
            self.assertEqual(save.stat(stat_id)["m_value"], target - 1)
            self.assertEqual(save.elements(name)[1]["m_currentCount"], target - 1)

    @requires_real_saves
    def test_failed_attempts_and_comparison(self):
        failed_air = reference.Save(FIXTURES / "historical_tests/01_air_failed.zip")
        failed_crystals = reference.Save(FIXTURES / "historical_tests/02_crystals_failed.zip")
        for save, fix in ((failed_air, "air-dancer"), (failed_crystals, "crystals")):
            name, _, stat_id, threshold = reference.COUNTERS[fix]
            self.assertEqual(save.stat(stat_id)["m_value"], threshold - 1)
            self.assertNotEqual(save.elements(name)[1]["m_currentCount"], threshold - 1)

        cases = (("02_after_air_failed.zip", "air-dancer"), ("03_after_crystals_failed.zip", "crystals"))
        jobs = []
        for index, (name, fix) in enumerate(cases):
            source = FIXTURES / "inputs" / name
            output = self.work / f"refused-{index}.zip"
            with self.assertRaisesRegex(reference.RecoveryError, "not recorded as completed"):
                run_repairs(source, output, [fix])
            jobs.append({"kind": "repair", "source": source, "fixes": [fix], "output": output})
        jobs.append({
            "kind": "compare", "source": FIXTURES / "inputs/00_initial.zip",
            "other": FIXTURES / "inputs/04_after_crystals_success.zip",
        })
        multi = FIXTURES / "multisnapshot/00_initial_three_snapshots.zip"
        active = archive_timestamp(reference.Save(multi).name)
        with zipfile.ZipFile(multi) as archive:
            historical = next(archive_timestamp(name) for name in archive.namelist()
                              if name.endswith(".AlkSave") and archive_timestamp(name) != active)
        jobs.append({"kind": "compare", "source": multi, "after": historical})
        outcomes = web_jobs(self.work, jobs)
        for value in outcomes[:2]:
            self.assertFalse(value["ok"])
            self.assertIn("not recorded as completed", value["error"])
        self.assertEqual(list(self.work.glob("*.zip")), [])
        self.assertTrue(outcomes[2]["ok"], outcomes[2].get("error"))
        self.assertTrue(any(change["category"] == "Statistics" and change["after"] == "10000"
                            for change in outcomes[2]["changes"]))
        self.assertTrue(outcomes[3]["ok"], outcomes[3].get("error"))

    def test_synthetic_lossless_tokens_and_malformed_archives(self):
        source = self.work / "precision.zip"
        timestamp = "134420933353563319"
        path = f"SaveSlot1/Save_{timestamp}/PopSaveGameSlot1Index0.AlkSave"
        stable = br'"synthetic_unchanged" : [9223372036854775807,9007199254740993,1.230004560E-08,"caf\u00e9"]'
        data = json.dumps(fixture(), ensure_ascii=False, separators=(",", ":")).encode()
        active_blob = blob(json_bytes=data[:-1] + b"," + stable + b"}")
        with zipfile.ZipFile(source, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("SaveSlot1/", b"")
            archive.writestr("SaveSlot1/lastSavedFolder.txt", (timestamp + "\r\n").encode())
            archive.writestr(path, active_blob)
            archive.writestr("SaveSlot1/Save_999/PopSaveGameSlot1Index0.AlkSave", blob(fixture()))
        original_hash = sha256(source.read_bytes())
        py = self.work / "precision-py.zip"
        js = self.work / "precision-ts.zip"
        run_repairs(source, py, ["air-dancer"])
        jobs = [{"kind": "repair", "source": source, "fixes": ["air-dancer"], "output": js}]
        corrupted_crc = bytearray(active_blob)
        corrupted_crc[-8] ^= 0x80
        stream = active_blob[1074:] + gzip.compress(b"", mtime=0)
        invalid_save_cases = [
            corrupted_crc,
            active_blob[:1058] + struct.pack("<Q", 2**64 - 1) + active_blob[1066:],
            active_blob[:1066] + struct.pack("<Q", len(stream)) + stream,
            blob(json_bytes=b'{"m_list":[],"m_list":[]}'),
        ]
        malformed = []
        for index, bad in enumerate(invalid_save_cases, 1):
            invalid = self.work / f"bad-save-{index}.zip"
            write_fixture(invalid, active_blob=bad)
            malformed.append(invalid)
        unsafe = self.work / "unsafe-zip.zip"
        write_fixture(unsafe, extra=[("../unsafe.txt", b"test")])
        malformed.append(unsafe)
        ambiguous = self.work / "ambiguous.zip"
        write_fixture(ambiguous, extra=[("SaveSlot2/lastSavedFolder.txt", b"123")])
        malformed.append(ambiguous)
        corrupt_zip = self.work / "corrupt-zip.zip"
        write_fixture(corrupt_zip)
        with zipfile.ZipFile(corrupt_zip, "a", compression=zipfile.ZIP_STORED) as archive:
            archive.writestr("companion.txt", b"unbroken synthetic marker")
        damaged = corrupt_zip.read_bytes().replace(b"unbroken synthetic marker", b"corrupted synthetic data!")
        self.assertEqual(len(damaged), corrupt_zip.stat().st_size)
        corrupt_zip.write_bytes(damaged)
        malformed.append(corrupt_zip)

        for index, invalid in enumerate(malformed, 1):
            output = self.work / f"bad-output-{index}.zip"
            with self.assertRaises(reference.SAVE_ERRORS):
                run_repairs(invalid, output, ["air-dancer"])
            jobs.append({"kind": "repair", "source": invalid, "fixes": ["air-dancer"], "output": output})
        replies = web_jobs(self.work, jobs)
        self.assertTrue(replies[0]["ok"], replies[0].get("error"))
        self.assert_parity(source, py, js)
        self.assertIn(stable, reference.Save(js).raw)
        self.assertEqual(reference.Save(js).name, path)
        self.assertEqual(sha256(source.read_bytes()), original_hash)
        for index, response in enumerate(replies[1:], 1):
            with self.subTest(malformed=malformed[index - 1].name):
                self.assertFalse(response["ok"])
                self.assertFalse((self.work / f"bad-output-{index}.zip").exists())

    def test_synthetic_localized_quest_escapes_match(self):
        data = fixture()
        quests = data["m_list"][0]["m_entities"][0]["m_frames"][0]["m_Data"]
        lost = next(quest for quest in quests if quest.get("m_GUID") == reference.LW_GUID)
        lost["m_elementName"] = "Les guerriers égarés"
        jobs, cases = [], []
        for ascii_only in False, True:
            src = self.work / f"localized-{ascii_only}.zip"
            py = self.work / f"localized-{ascii_only}-py.zip"
            ts = self.work / f"localized-{ascii_only}-ts.zip"
            text = json.dumps(data, ensure_ascii=ascii_only, separators=(",", ":")).encode("utf-8")
            write_fixture(src, active_blob=blob(json_bytes=text))
            run_repairs(src, py, ["honorable-end"])
            jobs.append({"kind": "repair", "source": src, "fixes": ["honorable-end"], "output": ts})
            cases.append((src, py, ts))
        for response, paths in zip(web_jobs(self.work, jobs), cases, strict=True):
            self.assertTrue(response["ok"], response.get("error"))
            self.assert_parity(*paths)

    def test_synthetic_individual_and_combined_repairs_match(self):
        source = self.work / "synthetic.zip"
        write_fixture(source)
        digest = sha256(source.read_bytes())
        jobs, cases = [], []
        scenarios = [(fix,) for fix in reference.FIXES]
        scenarios.append(reference.FIXES)
        for index, fixes in enumerate(scenarios):
            py = self.work / f"case-{index}-py.zip"
            ts = self.work / f"case-{index}-ts.zip"
            run_repairs(source, py, fixes)
            jobs.append({"kind": "repair", "source": source, "fixes": fixes, "output": ts})
            cases.append((fixes, py, ts))
        for response, (fixes, py, ts) in zip(web_jobs(self.work, jobs), cases, strict=True):
            with self.subTest(fixes=fixes):
                self.assertTrue(response["ok"], response.get("error"))
                self.assert_parity(source, py, ts)
        self.assertEqual(sha256(source.read_bytes()), digest)

    def test_synthetic_repair_layout_requires_existing_fields(self):
        jobs, expected = [], []
        for case, fix, reason, data in incompatible_layouts():
            src = self.work / f"{case}.zip"
            target = self.work / f"{case}-test.zip"
            write_fixture(src, data=data)
            digest = sha256(src.read_bytes())
            with self.subTest(case=case):
                with self.assertRaises(reference.RecoveryError) as rejected:
                    run_repairs(src, target, [fix])
                self.assertEqual(str(rejected.exception), reason)
            jobs.append({"kind": "repair", "source": src, "fixes": [fix], "output": target})
            expected.append((src, target, reason, digest))
        for response, (src, target, reason, digest) in zip(web_jobs(self.work, jobs), expected, strict=True):
            with self.subTest(case=src.stem):
                self.assertFalse(response["ok"])
                self.assertEqual(response["error"], reason)
                self.assertFalse(target.exists())
                self.assertEqual(sha256(src.read_bytes()), digest)


def archive_timestamp(name):
    return name.split("/")[-2].removeprefix("Save_")


def inventory_amount(save, name):
    records = save.player["m_playerInventoryProgressionData"]["m_inventory"]
    record, = (item for item in records if item["m_itemType"] == name)
    return record["m_itemAmount"]


def potion_stock(save):
    mage, = (entity for scene in save.levels for entity in scene["m_entities"]
             if entity.get("m_objectGUID") == 2102073558)
    items = mage["m_frames"][0]["m_dataList"][2]["m_inventoryStateInfoData"]["m_items"]
    return {entry["m_itemType"]: entry["m_itemAmount"] for entry in items
            if entry["m_itemType"] in reference.POTIONS}


if __name__ == "__main__":
    unittest.main(verbosity=2)
