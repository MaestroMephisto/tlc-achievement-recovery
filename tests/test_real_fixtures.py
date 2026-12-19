import hashlib
import json
from pathlib import Path
import tempfile
import unittest
import zipfile

import tlc_achievement_recovery as recovery


FIXTURES = Path(__file__).with_name("fixtures") / "real"
MANIFEST = FIXTURES / "manifest.json"


@unittest.skipUnless(MANIFEST.is_file(), "Local real-save dataset is unavailable")
class RealFixtureTests(unittest.TestCase):
    def test_all_minimal_save_snapshots(self):
        fixtures = json.loads(MANIFEST.read_text(encoding="utf-8"))["fixtures"]
        self.assertEqual(len(fixtures), 16)
        for name, metadata in fixtures.items():
            with self.subTest(fixture=name):
                source = FIXTURES / name
                save = recovery.Save(source)
                self.assertEqual(save.name, metadata["active_entry"])
                self.assertEqual(hashlib.sha256(save.blob).hexdigest(), metadata["active_alksave_sha256"])
                with zipfile.ZipFile(source) as archive:
                    self.assertIsNone(archive.testzip())
                    snapshots = [entry for entry in archive.namelist() if entry.endswith(".AlkSave")]
                    self.assertEqual(len(snapshots), metadata["snapshot_count"])
                    for entry in snapshots:
                        raw = recovery.unpack_save(archive.read(entry))
                        self.assertIsInstance(recovery.decode_json(raw[recovery.JSON_START:]), dict)

    def test_reference_repairs_match_successful_historical_records(self):
        for source, historical, fixes in (
            ("04_after_crystals_success.zip", "04_combat_success.zip", ("air-dancer", "shock-trooper")),
            ("07_after_crab_potions.zip", "07_honorable_end_success.zip", ("honorable-end",)),
        ):
            with self.subTest(fixture=source), tempfile.TemporaryDirectory() as work:
                path = FIXTURES / "inputs" / source
                snapshot = path.read_bytes()
                output = Path(work) / "test.zip"
                recovery.repair_archive(path, output, fixes, confirm_earned=True, emit=lambda line: None)
                expected = recovery.Save(FIXTURES / "historical_tests" / historical)
                self.assertTrue(recovery.Save(output).data == expected.data)
                self.assertEqual(path.read_bytes(), snapshot)
