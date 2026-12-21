import os
from pathlib import Path
import sys
import tempfile
import time
import unittest

from test_recovery import fixture, write_fixture
from tlc_achievement_recovery import ATHRA, Save
from tlc_recovery_gui import RecoveryApp, tk


class ReportTests(unittest.TestCase):
    def test_error_keeps_previously_emitted_lines(self):
        def partial_operation(emit):
            emit("Active save: Save_123")
            raise KeyError("m_value")

        report, failure = RecoveryApp.collect_report(partial_operation)
        self.assertIn("Active save: Save_123", report)
        self.assertIn("Stopped: Missing required save field or record: m_value", report)
        self.assertIsNotNone(failure)


@unittest.skipIf(sys.platform == "darwin" and os.environ.get("GITHUB_ACTIONS") == "true",
                 "Tk window tests require a desktop session on macOS")
class RecoveryAppTests(unittest.TestCase):
    def setUp(self):
        if tk is None:
            self.skipTest("Tkinter is unavailable")
        try:
            self.window = tk.Tk()
        except tk.TclError as exc:
            self.skipTest(f"Tk display is unavailable: {exc}")
        self.window.withdraw()
        self.app = RecoveryApp(self.window)
        self.addCleanup(self.app.close)
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.source = Path(temp.name) / "synthetic save.zip"
        write_fixture(self.source)

    def wait_for_report(self):
        deadline = time.monotonic() + 10
        while self.app.task is not None and time.monotonic() < deadline:
            self.window.update()
            time.sleep(0.01)
        self.assertIsNone(self.app.task, "GUI task did not finish")
        return self.app.report.get("1.0", "end-1c")

    def test_inspect_confirm_and_create_zip_through_gui(self):
        original = self.source.read_bytes()
        self.assertTrue(self.app.inspect_button.instate(["disabled"]))
        self.app.source.set(str(self.source))
        destination = Path(self.app.destination.get())
        self.assertEqual(destination, self.source.with_name("synthetic save_TEST.zip"))

        self.app.inspect_button.invoke()
        self.assertTrue(self.app.inspect_button.instate(["disabled"]))
        report = self.wait_for_report()
        self.assertIn("Focus Synthetic", report)
        self.assertNotIn("Shahbaz' Spirit", report)
        self.assertIn("original save", report)
        self.assertFalse(destination.exists())

        self.app.fixes["air-dancer"].set(True)
        self.assertTrue(self.app.repair_button.instate(["disabled"]))
        self.app.confirmed.set(True)
        self.app.fixes["shock-trooper"].set(True)
        self.assertFalse(self.app.confirmed.get())
        self.assertTrue(self.app.repair_button.instate(["disabled"]))
        self.app.confirmed.set(True)
        self.app.repair_button.invoke()
        report = self.wait_for_report()
        self.assertIn("Verified disposable test archive", report)
        self.assertIn("aerial combo", report)
        self.assertIn("yellow-flashing attack", report)
        self.assertIn("restore the original backed-up slot", report)
        self.assertNotIn("Visit the Mage", report)
        self.assertEqual(Save(destination).elements("!AirDancer_KillNMEInTheAir")[1]["m_currentCount"], 29)
        self.assertEqual(self.source.read_bytes(), original)

    def test_specific_athra_hint_only_for_pending_condition(self):
        data = fixture()
        quests = next(frame["m_Data"] for scene in data["m_list"] for entity in scene["m_entities"]
                      for frame in entity.get("m_frames", []) if frame.get("@type", "").endswith("QuestSaveDataFrame"))
        step = next(q for q in quests if q["m_elementName"] == ATHRA)["m_questElementsFlatList"][1]
        step["m_elementName"] = "Focus Anti Air"
        self.app.source.set(str(self.source))
        for state in ("Started", "Ended"):
            step["m_currentState"] = state
            write_fixture(self.source, data=data)
            self.app.inspect_button.invoke()
            report = self.wait_for_report()
            self.assertEqual("Shahbaz' Spirit" in report, state == "Started")
            self.assertEqual("original save" in report, state == "Started")

    def test_auto_name_skips_existing_files_and_supports_retry(self):
        first = self.source.with_name("synthetic save_TEST.zip")
        first.write_bytes(b"keep")
        self.app.source.set(str(self.source))
        self.assertEqual(Path(self.app.destination.get()), first.with_stem("synthetic save_TEST_2"))
        self.app.fixes["crystals"].set(True)
        self.app.confirmed.set(True)
        for number in (2, 3):
            self.app.repair_button.invoke()
            self.assertIn("Verified disposable test archive", self.wait_for_report())
            self.assertTrue(first.with_stem(f"synthetic save_TEST_{number}").is_file())
        self.assertEqual(first.read_bytes(), b"keep")

    def test_existing_destination_reports_error_and_allows_retry(self):
        self.app.source.set(str(self.source))
        self.app.destination.set(str(self.source))
        self.app.fixes["crystals"].set(True)
        self.app.confirmed.set(True)
        original = self.source.read_bytes()
        self.app.repair_button.invoke()
        report = self.wait_for_report()
        self.assertIn("refusing to overwrite", report)
        self.assertNotIn("What to do in the game", report)
        self.assertEqual(self.source.read_bytes(), original)

        destination = self.source.with_name("retry.zip")
        self.app.destination.set(str(destination))
        self.app.repair_button.invoke()
        self.assertIn("Verified disposable test archive", self.wait_for_report())
        self.assertTrue(destination.is_file())
