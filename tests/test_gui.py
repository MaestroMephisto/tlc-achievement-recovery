import os
from pathlib import Path
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

from tlc_language import LANGUAGES, Translation, initial_language, initial_name_mode, remember_language, remember_name_mode
from tlc_objective_catalog import load_catalog

from test_recovery import element, fixture, quest, write_fixture
from tlc_achievement_recovery import ATHRA, Save
from tlc_recovery_gui import RecoveryApp, tk


class ReportTests(unittest.TestCase):
    def test_error_keeps_previously_emitted_lines(self):
        def partial_operation(emit):
            emit("Active save: Save_123")
            raise KeyError("m_value")

        report, failure, _ = RecoveryApp.collect_result(partial_operation)
        self.assertIn("Active save: Save_123", report)
        self.assertIsInstance(failure, KeyError)
        self.assertIn("m_value", str(failure))

    def test_title_and_text_coverage(self):
        en = Translation("en")
        for code in LANGUAGES:
            tr = Translation(code)
            self.assertEqual(tr.text.keys(), en.text.keys())
            self.assertEqual(tr.steps.keys(), en.steps.keys())
            self.assertEqual(tr.actions.keys(), en.actions.keys())
            self.assertTrue(all(v.strip() for v in tr.text.values()))
            self.assertEqual(len(set(tr.names.values())), 42)
            self.assertEqual(tr.names["mixologist"], "Mixologist (Ubisoft Core)")
            self.assertEqual(tr.names["silver-claw"], "The Silver Claw (Ubisoft Core)")
            for o in load_catalog()["objectives"]:
                if o["category"].startswith("steam-"):
                    self.assertEqual(en.names[o["id"]], o["title"])
                    self.assertTrue(tr.names[o["id"]])

    def test_steam_web_reports_are_specific_to_the_replayed_action(self):
        for code in LANGUAGES:
            tr = Translation(code)
            self.assertEqual(set(tr.replay_reports), {"time-served", "natural-resources"})
            for key in tr.replay_reports:
                self.assertIn("Steam", tr.replay_report(key, "replay"))
                self.assertIn(tr["reportedReplay"], tr.instructions(trial=(key, "replay")))
            for selection in (("time-served", "sequence"), ("natural-resources", "condition"),
                              ("natural-resources", "counter"), ("deadly-trap", "replay")):
                self.assertIsNone(tr.replay_report(*selection))
                self.assertIn(tr["coverageExperimental"], tr.instructions(trial=selection))

    def test_preference_and_system_fallback(self):
        with tempfile.TemporaryDirectory() as folder, patch("tlc_language.system_language") as system:
            path = Path(folder) / "language.txt"
            with patch("tlc_language.preference_file", return_value=path):
                system.return_value = "it-IT"
                self.assertEqual(initial_language(), "it")
                self.assertEqual(initial_name_mode(), "local")
                remember_name_mode("both")
                self.assertEqual(initial_name_mode(), "both")
                remember_language("fr")
                self.assertEqual(initial_language(), "fr")
                path.write_text("invalid")
                self.assertEqual(initial_language(), "it")
                system.return_value = "ja_JP"
                self.assertEqual(initial_language(), "en")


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
        self.app = RecoveryApp(self.window, language='en', name_mode='local')
        self.window.update_idletasks()
        self.addCleanup(self.app.close)
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.source = Path(temp.name) / "synthetic save.zip"
        write_fixture(self.source)

    def test_artwork_and_compact_layout_preserve_selection(self):
        from desktop import theme

        banner = self.app.banner
        self.assertTrue(all(banner.scenes + banner.titles + [banner.ornament]))
        self.assertEqual(theme.picture(self.window, "icon").width(), 32)
        selected = next(iter(self.app.fixes.values()))
        selected.set(True)
        height = int(banner.canvas["height"])
        banner.resize(True)
        self.assertLess(int(banner.canvas["height"]), height)
        banner.resize(False)
        self.assertEqual(int(banner.canvas["height"]), height)
        self.assertTrue(selected.get())

    def test_missing_artwork_keeps_text_fallback(self):
        from desktop import theme

        with patch.object(theme, "ART", self.source.parent / "missing"):
            self.assertIsNone(theme.picture(self.window, "title"))
            banner = theme.Banner(self.window)
            self.assertEqual(banner.titles, [None, None])
            banner.resize(True)
            banner.canvas.destroy()

    def wait_for_report(self):
        deadline = time.monotonic() + 10
        while self.app.task is not None and time.monotonic() < deadline:
            self.window.update()
            time.sleep(0.01)
        self.assertIsNone(self.app.task, "GUI task did not finish")
        return self.app.report.get("1.0", "end-1c")

    def select_jailer(self):
        data = fixture()
        quests = next(frame["m_Data"] for scene in data["m_list"] for entity in scene["m_entities"]
                      for frame in entity.get("m_frames", []) if frame.get("@type", "").endswith("QuestSaveDataFrame"))
        quests.append(quest("!Jailer Death Manager", [
            element(0), element(1, "Boss Death"), element(2, "Achievement"),
            element(3), element(4, "ContentSequenceOf_Test"),
        ], m_GUID="6fd719fd24ad6de47bc239da093262fe"))
        write_fixture(self.source, data=data)
        app = self.app
        app.source.set(str(self.source))
        app.inspect_button.invoke()
        self.wait_for_report()
        app.tabs.select(1)
        self.window.update()
        self.assertEqual(len(app.objective_box["values"]), 23)
        app.objective_box.set("Time Served")
        app.objective_box.event_generate("<<ComboboxSelected>>")
        self.window.update()
        self.assertEqual(len(app.method_box["values"]), 2)

    @patch("tlc_recovery_gui.remember_language")
    def test_switch_language_preserves_preview_and_method(self, remember):
        self.select_jailer()
        app = self.app
        app.method_box.current(1)
        app.method_box.event_generate("<<ComboboxSelected>>")
        app.preview_button.invoke()
        self.wait_for_report()
        before = app.preview
        target = app.destination.get()
        for code in ("fr", "es", "de", "en", "it"):
            app.language_box.set(LANGUAGES[code])
            app.language_box.event_generate("<<ComboboxSelected>>")
            self.window.update()
            self.assertEqual(app.trial_selection(), ("time-served", "sequence"))
            self.assertIn(app.tr["trialUnconfirmed"], app.hint.cget("text"))
            self.assertNotIn(app.tr.replay_reports["time-served"], app.hint.cget("text"))
            self.assertEqual(app.preview, before)
            self.assertEqual(app.destination.get(), target)
            self.assertEqual(app.objective_box.get(), app.tr.names["time-served"])
            self.assertEqual(app.method_box.get(), app.tr["sequence"])
            self.assertIn(app.tr["sequence"], app.report.get("1.0", "end"))
        remember.assert_called_with("it")
        self.assertEqual(app.objective_box.get(), "Ora d'aria")
        self.assertEqual(app.fix_buttons["air-dancer"].cget("text"), "Danza in aria")
        self.assertEqual(app.fix_buttons["mixologist"].cget("text"), "Mixologist (Ubisoft Core)")
        app.confirmed.set(True)
        app.risk.set(True)
        app.repair_button.invoke()
        report = self.wait_for_report()
        self.assertIn("ZIP di prova verificato", report)
        self.assertIn("Ora d'aria", report)
        self.assertNotIn("Time Served", report)
        self.assertEqual(Save(Path(target)).elements("!Jailer Death Manager")[3]["m_currentState"], "Unavailable")

    @patch("tlc_recovery_gui.remember_language")
    def test_italian_errors_and_repair_report(self, remember):
        app = self.app
        app.language_box.set("Italiano")
        app.language_box.event_generate("<<ComboboxSelected>>")
        self.window.update()
        app.source.set(str(self.source))
        app.inspect_button.invoke()
        self.assertIn("Tutto il tempo del mondo", self.wait_for_report())
        app.destination.set(str(self.source))
        app.fixes["crystals"].set(True)
        app.confirmed.set(True)
        app.repair_button.invoke()
        self.assertIn("non sovrascrive", self.wait_for_report())

    @patch("tlc_recovery_gui.remember_language")
    @patch("tlc_recovery_gui.remember_name_mode")
    def test_names_independent_from_interface(self, remember, _):
        self.select_jailer()
        app = self.app
        app.preview_button.invoke()
        self.wait_for_report()
        before = (app.preview, app.destination.get(), app.trial_selection())
        app.language_box.set("Italiano")
        app.language_box.event_generate("<<ComboboxSelected>>")
        for index, title in [(1, "Time Served"), (2, "Ora d'aria (Time Served)"), (0, "Ora d'aria")]:
            app.name_box.current(index)
            app.name_box.event_generate("<<ComboboxSelected>>")
            self.window.update()
            self.assertEqual(app.objective_box.get(), title)
            self.assertEqual(before, (app.preview, app.destination.get(), app.trial_selection()))
            self.assertTrue(app.report.get("1.0", "end").startswith(title))
            self.assertEqual(app.preview_button.cget("text"), "Anteprima")
            self.assertEqual(app.fix_buttons["mixologist"].cget("text"), "Mixologist (Ubisoft Core)")
        remember.assert_called_with("local")

    def test_isolated_trial_with_preview_and_confirmation(self):
        self.select_jailer()
        app = self.app
        original = self.source.read_bytes()
        self.assertTrue(app.repair_button.instate(["disabled"]))
        app.preview_button.invoke()
        self.assertIn("Time Served", self.wait_for_report())
        self.assertIn(app.tr.replay_reports["time-served"], app.hint.cget("text"))
        self.assertIn(app.tr["warning"], app.hint.cget("text"))
        self.assertNotIn(app.tr["trialUnconfirmed"], app.hint.cget("text"))
        output = Path(app.destination.get())
        self.assertFalse(output.exists())
        self.assertTrue(app.repair_button.instate(["disabled"]))
        app.confirmed.set(True)
        self.assertTrue(app.repair_button.instate(["disabled"]))
        app.risk.set(True)
        app.repair_button.invoke()
        self.assertIn("restore the original", self.wait_for_report())
        first = Save(output).elements("!Jailer Death Manager")
        self.assertEqual(first[1]["m_currentState"], "Ended")
        self.assertEqual(first[2]["m_currentState"], "DataNotLoaded")
        self.assertEqual(first[3]["m_currentState"], "Ended")
        app.method_box.current(1)
        app.method_box.event_generate("<<ComboboxSelected>>")
        self.window.update()
        self.assertFalse(app.confirmed.get() or app.risk.get())
        self.assertTrue(app.repair_button.instate(["disabled"]))
        app.preview_button.invoke()
        self.wait_for_report()
        app.confirmed.set(True)
        app.risk.set(True)
        app.repair_button.invoke()
        self.wait_for_report()
        second = Path(app.destination.get())
        self.assertNotEqual(second, output)
        self.assertEqual(Save(second).elements("!Jailer Death Manager")[3]["m_currentState"], "Unavailable")
        self.assertEqual(self.source.read_bytes(), original)

    def test_trial_rejects_replaced_source_and_clears_stale_state(self):
        self.select_jailer()
        app = self.app
        app.preview_button.invoke()
        self.wait_for_report()
        write_fixture(self.source)
        app.confirmed.set(True)
        app.risk.set(True)
        app.repair_button.invoke()
        self.assertIn("changed", self.wait_for_report())
        self.assertFalse(Path(app.destination.get()).exists())
        app.source.set("")
        self.assertTrue(app.preview_button.instate(["disabled"]))
        self.assertFalse(app.confirmed.get() or app.risk.get())

    def test_dlc_separates_trials_and_resets_approval(self):
        from test_trials import dlc_quest
        data = fixture()
        data["m_list"][0]["m_entities"][0]["m_frames"][0]["m_Data"].append(dlc_quest("the-dead-die-twice"))
        write_fixture(self.source, data=data)
        app = self.app
        app.source.set(str(self.source))
        app.inspect_button.invoke()
        self.wait_for_report()
        app.tabs.select(2)
        self.window.update()
        self.assertEqual(len(app.objective_box["values"]), 11)
        self.assertIn("Defeat Uvishka", app.report.get("1.0", "end"))
        self.assertEqual(app.trial_selection(), ("the-dead-die-twice", "dlcAfterBoss"))
        app.preview_button.invoke()
        self.assertIn("#12", self.wait_for_report())
        app.confirmed.set(True)
        app.risk.set(True)
        self.assertFalse(app.repair_button.instate(["disabled"]))
        app.tabs.select(1)
        self.window.update()
        self.assertEqual(len(app.objective_box["values"]), 23)
        self.assertIsNone(app.preview)
        self.assertFalse(app.confirmed.get() or app.risk.get())
        app.tabs.select(2)
        self.window.update()
        app.objective_box.set("Remember Me")
        app.objective_box.event_generate("<<ComboboxSelected>>")
        self.window.update()
        self.assertTrue(app.preview_button.instate(["disabled"]))
        self.assertTrue(app.repair_button.instate(["disabled"]))

    def test_no_trial_on_incompatible_slot(self):
        app = self.app
        app.source.set(str(self.source))
        app.tabs.select(1)
        self.window.update()
        app.inspect_button.invoke()
        self.wait_for_report()
        self.assertTrue(app.preview_button.instate(["disabled"]))
        self.assertTrue(app.repair_button.instate(["disabled"]))
        self.assertFalse(app.method_box["values"])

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
        self.assertNotIn("Shahbaz’ Spirit", report)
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
        self.assertIn("move the test slot out of Saves first", report)
        self.assertIn("Never merge the two folders", report)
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
            self.assertEqual("Shahbaz’ Spirit" in report, state == "Started")
            self.assertEqual("original save" in report, state == "Started")

    def test_verified_repair_rejects_another_valid_zip_after_inspection(self):
        app = self.app
        app.source.set(str(self.source))
        app.inspect_button.invoke()
        self.wait_for_report()
        app.fixes["air-dancer"].set(True)
        app.confirmed.set(True)
        other = fixture()
        other["unrelated"] = "Another valid archive"
        write_fixture(self.source, data=other)
        destination = Path(app.destination.get())
        app.repair_button.invoke()
        self.assertIn("changed", self.wait_for_report())
        self.assertFalse(destination.exists())
        self.assertFalse(app.confirmed.get())
        app.confirmed.set(True)
        self.assertTrue(app.repair_button.instate(["disabled"]))
        app.inspect_button.invoke()
        self.wait_for_report()
        app.confirmed.set(True)
        app.repair_button.invoke()
        self.assertIn("Verified disposable test archive", self.wait_for_report())
        self.assertEqual(Save(destination).data["unrelated"], "Another valid archive")

    def test_honorable_end_is_exclusive_in_both_selection_orders(self):
        app = self.app
        app.source.set(str(self.source))
        air = app.fix_buttons["air-dancer"]
        advanced = app.fix_buttons["honorable-end"]
        air.invoke()
        self.assertTrue(advanced.instate(["disabled"]))
        self.assertFalse(app.fix_buttons["crystals"].instate(["disabled"]))
        air.invoke()
        advanced.invoke()
        self.assertTrue(air.instate(["disabled"]))
        app.confirmed.set(True)
        self.assertTrue(app.repair_button.instate(["disabled"]))
        app.advanced_confirmation.invoke()
        self.assertFalse(app.repair_button.instate(["disabled"]))
        app.fixes["air-dancer"].set(True)
        app.confirmed.set(True)
        app.advanced_confirmed.set(True)
        self.assertTrue(app.repair_button.instate(["disabled"]))
        app.fixes["air-dancer"].set(False)
        advanced.invoke()
        self.assertFalse(app.advanced_confirmed.get())
        self.assertFalse(air.instate(["disabled"]))

    def test_invalid_dlc_state_does_not_break_other_reports(self):
        from test_trials import dlc_quest
        data = fixture()
        invalid = dlc_quest("total-recall")
        invalid["m_questElementsFlatList"][4]["m_currentState"] = None
        quests = data["m_list"][0]["m_entities"][0]["m_frames"][0]["m_Data"]
        quests.extend([invalid, dlc_quest("the-dead-die-twice")])
        write_fixture(self.source, data=data)
        app = self.app
        app.source.set(str(self.source))
        app.inspect_button.invoke()
        self.wait_for_report()
        app.tabs.select(2)
        self.window.update()
        app.objective_box.set(app.tr.names["total-recall"])
        app.objective_changed()
        self.assertIn(app.tr["dlcNoTest"], app.report.get("1.0", "end"))
        self.assertTrue(app.preview_button.instate(["disabled"]))
        app.objective_box.set(app.tr.names["the-dead-die-twice"])
        app.objective_changed()
        self.assertIn("Defeat Uvishka", app.report.get("1.0", "end"))
        self.assertFalse(app.preview_button.instate(["disabled"]))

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
