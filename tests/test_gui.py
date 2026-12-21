import os
from pathlib import Path
import sys
import tempfile
import time
import unittest

from test_recovery import write_fixture
from tlc_achievement_recovery import Save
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
        self.assertIn("Shahbaz' Spirit", report)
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
