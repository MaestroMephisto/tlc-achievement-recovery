#!/usr/bin/env python3
"""Tk interface for offline TLC save inspection and recovery."""

from concurrent.futures import ThreadPoolExecutor
from functools import partial
import hashlib
import os
from pathlib import Path
import sys
import traceback

try:
    import tkinter as tk
    from tkinter import filedialog, ttk
except ImportError:
    tk = None

try:
    import tlc_achievement_recovery as recovery
except ModuleNotFoundError as exc:
    if exc.name != "tlc_achievement_recovery":
        raise
    recovery = None


REPAIR_LABELS = {
    "air-dancer": "Air Dancer",
    "shock-trooper": "Shock Trooper",
    "crystals": "All the Time in the World",
    "maneater": "The Maneater",
    "parallel-universe": "Parallel Universe",
    "silver-claw": "The Silver Claw (Ubisoft Core)",
    "mixologist": "Mixologist (Ubisoft Core)",
    "honorable-end": "An Honorable End",
}
IN_GAME_STEPS = {
    'air-dancer':
        'Launch a weak enemy into the air and finish it with an aerial combo. Repeat with another enemy '
        'if the achievement stays locked.',
    'shock-trooper':
        'Parry a yellow-flashing attack and make sure the follow-up opportunity attack kills the enemy.',
    'crystals':
        'Collect at least one Time Crystal. If the achievement stays locked, collect a few more to give '
        'the game another chance to register it.',
    'maneater':
        'Let the test save finish loading, then check for the award. Loading was enough in the verified '
        'test. The Manticore stays defeated.',
    'parallel-universe':
        'Let the test save finish loading, then check for the award. Loading was enough in the verified '
        'test. Alternate Sargon stays defeated.',
    'silver-claw':
        'Use the Catacombs fast travel point in the Depths. Head right, then up into the short corridor '
        'to the giant crab. Break its armored claw with an Athra Surge and defeat it. Check the Core '
        'challenge in Ubisoft Connect.',
    'mixologist':
        'Visit the Mage in the Haven and buy all three potion-efficiency upgrades again. Look for '
        'efficiency in the shop menu. Check the Core challenge in Ubisoft Connect.',
    'honorable-end':
        'Check the award after loading. If it stays locked, defeat one restored warrior in the Tower of '
        'Silence or the Depths. The Tower of Silence was used in the successful test. Restore your '
        'original immediately after the check.',
}
ZIP_TYPES = [("ZIP archive", "*.zip"), ("All files", "*")]
METHOD_LABELS = {
    "replay": "Replay only the award or statistics action",
    "sequence": "Replay the award and the following actions",
    "counter": "Set the quest count and possible global statistic to 4",
    "condition": "Set only the quest count to 4",
    "recheck": "Reopen the conditions for another check",
    "surge": "Reopen only Shahbaz’s Spirit",
    "visit": "Reopen the visit to the area",
    "refresh": "Reload pending checks and preserve their counts",
}
TRIAL_ACTIONS = {
    "deadly-trap": "Throw an enemy into spikes and kill it.",
    "natural-resources": "Collect another ore. If none remain, try the event replay instead.",
    "betrayal": "Kill an enemy using the Dimensional Claw.",
    "blessing-of-shamshir": "Visit the forge and check both weapon upgrades. Buy a remaining upgrade if available.",
    "charitable-soul": "Open the side quest log and revisit the last quest location.",
    "elixir-of-gods": "Check your health at a Wak-Wak tree and collect a remaining petal if available.",
    "glory-of-faravahar": "Change the equipped amulets at a Wak-Wak tree and check necklace capacity.",
    "tools-of-a-prophet": "Open your collection at a Wak-Wak tree and equip a different amulet.",
    "tree-of-life": "Speak to a Wak-Wak head again, starting with the last one you found.",
    "cyras-last-hope": "Leave and return to the herbalist’s last camp in Hyrcanian Forest.",
    "spectre-of-the-seas": "Return to the ghost ship from the lighthouse.",
    "warrior-within": "Use the Athra Surges still marked as pending.",
}


def trial_action(objective, method):
    if method in ("replay", "sequence"):
        return "Let the slot finish loading. Check Steam, then revisit the event location if still locked."
    if method == "surge":
        return "Equip Shahbaz’s Spirit at a Wak-Wak tree and use it in combat."
    return TRIAL_ACTIONS.get(objective, "Repeat the pending action in the game and check Steam.")


def inspect_slot(source, *, emit):
    save = recovery.Save(source)
    pending = save.inspect(emit=emit)
    try:
        import tlc_trials
        from tlc_objective_catalog import load_catalog

        titles = {o["title"]: o["id"] for o in load_catalog()["objectives"]
                  if o["category"] == "steam-base" and o["coverage"] == "experimental"}
        pairs = tlc_trials.available_trials(save)
        count = len({key for key, _ in pairs})
        emit(f"Experimental: {len(pairs)} methods available for {count} of {len(titles)} "
             "other base-game achievements. Open the Experimental tab to preview one.")
    except (ImportError, *recovery.SAVE_ERRORS) as exc:
        emit("Experimental methods unavailable. Extract the complete project ZIP.")
        emit(recovery.describe_save_error(exc))
        titles, pairs = {}, []
    return pending, titles, pairs, save.source_hash


def prepare_trial(source, selection, source_hash, *, emit, output=None, preview=None, confirmed=False):
    import tlc_trials

    save = recovery.Save(source)
    recovery.require(save.source_hash == source_hash, "Source ZIP changed. Inspect the save again.")
    changes = tlc_trials.apply_trial(save, *selection)
    signature = (selection, source_hash, hashlib.sha256(save.js).digest())
    if output is not None:
        recovery.require(confirmed and signature == preview, "Confirm and preview this method before writing.")
        save.write(output, emit=emit)
    else:
        for line in changes:
            emit(line)
    return signature


def format_test_instructions(fixes, trial=None):
    steps = [
        "What to do in the game",
        "",
        "1. Close the game. Extract the test ZIP separately. Move the current slot somewhere safe "
        "and put the complete test slot folder in Saves. Keep the test copy out of cloud saves.",
        "2. Start the game, load the test slot and follow the steps below.",
    ]
    for fix in fixes:
        steps.extend(("", REPAIR_LABELS[fix], IN_GAME_STEPS[fix]))
    if trial:
        title, selection = trial
        steps.extend(("", title + " (experimental)", trial_action(*selection)))
    steps.extend((
        "",
        "3. Check Steam or Ubisoft Connect. Close the game and restore the original backed-up "
        "slot, even if the award is still locked.",
    ))
    return "\n".join(steps)


def athra_hint(pending):
    if not pending:
        return ""
    hint = "Warrior Within: use the original save. "
    if "Focus Anti Air" in pending:
        hint += "Equip Shahbaz' Spirit at a Wak-Wak tree and use it in the game. "
    if set(pending) - {"Focus Anti Air"}:
        hint += "Try the pending Athra Surges listed below. If unsure, try all ten base-game surges in turn."
    return hint.strip()


class RecoveryApp:
    def __init__(self, window):
        self.window = window
        self.executor = ThreadPoolExecutor(max_workers=1)
        self.task = None
        self.source = tk.StringVar(window)
        self.destination = tk.StringVar(window)
        self.confirmed = tk.BooleanVar(window)
        self.risk = tk.BooleanVar(window)
        self.experimental = False
        self.trial_titles = {}
        self.trials = []
        self.source_hash = None
        self.preview = None
        self.status = tk.StringVar(window, "Ready")
        self.fixes = {fix: tk.BooleanVar(window) for fix in recovery.FIXES}
        self.suggested_destination = ""
        self.inputs = []

        window.title("TLC Achievement Recovery — MaestroMephisto")
        window.minsize(720, 600)
        window.protocol("WM_DELETE_WINDOW", self.close)
        window.columnconfigure(0, weight=1)
        window.rowconfigure(0, weight=1)
        form = ttk.Frame(window, padding=18)
        form.grid(sticky="nsew")
        form.columnconfigure(0, weight=1)
        form.rowconfigure(5, weight=1)

        ttk.Label(
            form,
            text=("Inspect one complete slot ZIP. The first tab covers six achievements and two Core challenges. "
                  "For the other 23 base achievements, open Experimental."),
            wraplength=670,
        ).grid(row=0, column=0, sticky="w", pady=(0, 12))

        paths = ttk.Frame(form)
        paths.grid(row=1, column=0, sticky="ew")
        paths.columnconfigure(1, weight=1)
        self.source_entry = self.add_path(paths, 0, "Source ZIP", self.source, self.choose_source)
        self.add_path(paths, 1, "Test ZIP", self.destination, self.choose_destination)

        self.tabs = ttk.Notebook(form)
        self.tabs.grid(row=2, column=0, sticky="ew", pady=(10, 8))
        repairs = ttk.Frame(self.tabs, padding=10)
        self.tabs.add(repairs, text="Repairs to replay")
        repairs.columnconfigure((0, 1), weight=1)
        for index, (fix, selected) in enumerate(self.fixes.items()):
            button = ttk.Checkbutton(repairs, text=REPAIR_LABELS[fix], variable=selected)
            button.grid(row=index // 2, column=index % 2, sticky="w", padx=(0, 12), pady=2)
            self.inputs.append(button)
            selected.trace_add("write", self.reset_confirmation)

        panel = ttk.Frame(self.tabs, padding=10)
        self.tabs.add(panel, text="Experimental")
        panel.columnconfigure(1, weight=1)
        ttk.Label(panel, text="Achievement").grid(row=0, column=0, sticky="w", padx=(0, 12))
        self.objective_box = ttk.Combobox(panel, state="readonly", height=12)
        self.objective_box.grid(row=0, column=1, sticky="ew")
        self.objective_box.bind("<<ComboboxSelected>>", self.objective_changed)
        ttk.Label(panel, text="Method").grid(row=1, column=0, sticky="w")
        self.method_box = ttk.Combobox(panel, state="readonly")
        self.method_box.grid(row=1, column=1, sticky="ew", pady=5)
        self.method_box.bind("<<ComboboxSelected>>", self.method_changed)
        self.hint = ttk.Label(panel, wraplength=630)
        self.hint.grid(row=2, column=0, columnspan=2, sticky="w")
        self.risk_box = ttk.Checkbutton(panel, variable=self.risk,
            text="I accept that this test can replay other events or prevent loading. I’ll restore my backup.")
        self.risk_box.grid(row=3, column=0, columnspan=2, sticky="w", pady=(4, 0))
        self.tabs.bind("<<NotebookTabChanged>>", self.tab_changed)
        self.confirmation = ttk.Checkbutton(
            form, text="I earned the selected objectives, they are still locked and I have an untouched backup.",
            variable=self.confirmed,
        )
        self.confirmation.grid(row=3, column=0, sticky="w", pady=(0, 8))
        self.inputs.append(self.confirmation)

        actions = ttk.Frame(form)
        actions.grid(row=4, column=0, sticky="ew", pady=(0, 8))
        actions.columnconfigure(3, weight=1)
        self.inspect_button = ttk.Button(actions, text="Inspect save", command=self.start_inspect)
        self.inspect_button.grid(row=0, column=0, padx=(0, 8))
        self.preview_button = ttk.Button(actions, text="Preview", command=self.start_preview)
        self.preview_button.grid(row=0, column=1, padx=(0, 8))
        self.preview_button.grid_remove()
        self.repair_button = ttk.Button(actions, text="Create test ZIP", command=self.start_repair)
        self.repair_button.grid(row=0, column=2)
        ttk.Label(actions, textvariable=self.status).grid(row=0, column=3, sticky="e")

        report = ttk.LabelFrame(form, text="Report", padding=6)
        report.grid(row=5, column=0, sticky="nsew")
        report.columnconfigure(0, weight=1)
        report.rowconfigure(0, weight=1)
        self.report = tk.Text(
            report, width=70, height=9, wrap="word", font="TkFixedFont",
            padx=6, pady=4, state="disabled", takefocus=True,
        )
        self.report.grid(row=0, column=0, sticky="nsew")
        scrollbar = ttk.Scrollbar(report, orient="vertical", command=self.report.yview)
        scrollbar.grid(row=0, column=1, sticky="ns")
        self.report.configure(yscrollcommand=scrollbar.set)

        self.source.trace_add("write", self.source_changed)
        self.destination.trace_add("write", self.destination_changed)
        self.confirmed.trace_add("write", self.refresh)
        self.risk.trace_add("write", self.refresh)
        self.refresh()
        self.source_entry.focus_set()

    def add_path(self, parent, row, label, value, browse):
        ttk.Label(parent, text=label).grid(row=row, column=0, sticky="w", padx=(0, 12), pady=3)
        entry = ttk.Entry(parent, textvariable=value, width=50)
        entry.grid(row=row, column=1, sticky="ew", pady=3)
        button = ttk.Button(parent, text="Browse…", command=browse)
        button.grid(row=row, column=2, padx=(8, 0), pady=3)
        self.inputs.extend((entry, button))
        return entry

    def reset_confirmation(self, *_):
        self.confirmed.set(False)

    def source_changed(self, *_):
        self.trial_titles = {}
        self.trials = []
        self.source_hash = None
        self.objective_box.configure(values=())
        self.objective_box.set("")
        self.objective_changed()

    def tab_changed(self, *_):
        experimental = self.tabs.index("current") == 1
        if self.experimental == experimental:
            return
        self.experimental = experimental
        if experimental:
            self.preview_button.grid()
            for value in self.fixes.values():
                value.set(False)
        else:
            self.preview_button.grid_remove()
        self.method_changed()

    def trial_selection(self):
        if not self.experimental:
            return None
        key = self.trial_titles.get(self.objective_box.get())
        return next(((obj, method) for obj, method in self.trials
                     if obj == key and METHOD_LABELS[method] == self.method_box.get()), None)

    def objective_changed(self, *_):
        key = self.trial_titles.get(self.objective_box.get())
        methods = [METHOD_LABELS[m] for obj, m in self.trials if obj == key]
        self.method_box.configure(values=methods)
        self.method_box.set(methods[0] if methods else "")
        self.method_changed()

    def method_changed(self, *_):
        self.preview = None
        self.confirmed.set(False)
        self.risk.set(False)
        self.suggest_output()
        self.show_report("")
        self.status.set("Ready")
        selection = self.trial_selection()
        if self.source_hash is None:
            hint = "Choose a Source ZIP and click Inspect save to find compatible tests."
        elif not self.trial_titles:
            hint = "Experimental methods unavailable. Extract the complete project ZIP and inspect again."
        elif not selection:
            hint = "No compatible test for this achievement in the active save. Try another backup."
        else:
            obj, method = selection
            hint = "Unverified in game. Preview one method at a time, starting from the original ZIP."
            if obj == "warrior-within":
                hint = "First try all ten Athra Surges on the original. Only test edits if still locked."
            elif obj == "cyras-last-hope":
                hint = "This location may refer to another place. Its link to the camp is uncertain."
            elif method == "counter":
                hint = "The proposed global statistic might track something else. Check the preview."
        self.hint.configure(text=hint)
        self.refresh()

    def destination_changed(self, *_):
        self.suggested_destination = ""
        self.refresh()

    def suggest_output(self):
        if self.destination.get() not in ("", self.suggested_destination):
            return
        path = Path(self.source.get())
        name = ""
        if path.name:
            selection = self.trial_selection()
            suffix = "_" + "_".join(selection) if selection else ""
            stem = f"{path.stem}{suffix}_TEST"
            name = str(path.with_name(f"{stem}.zip"))
            number = 2
            while os.path.lexists(name):
                name = str(path.with_name(f"{stem}_{number}.zip"))
                number += 1
        self.destination.set(name)
        self.suggested_destination = name

    def choose_source(self):
        path = filedialog.askopenfilename(parent=self.window, title="Open a save ZIP", filetypes=ZIP_TYPES)
        if path:
            self.source.set(path)

    def choose_destination(self):
        path = Path(self.destination.get())
        chosen = filedialog.asksaveasfilename(
            parent=self.window, title="Choose a new test ZIP",
            filetypes=ZIP_TYPES, defaultextension=".zip",
            initialdir=str(path.parent), initialfile=path.name, confirmoverwrite=False,
        )
        if chosen:
            self.destination.set(chosen)

    def refresh(self, *_):
        can_inspect = self.task is None and bool(self.source.get())
        selection = self.trial_selection()
        reviewed = self.preview is not None and self.preview[:2] == (selection, self.source_hash)
        can_repair = can_inspect and bool(self.destination.get()) and self.confirmed.get()
        if self.experimental:
            can_repair = can_repair and reviewed and self.risk.get()
        else:
            can_repair = can_repair and any(selected.get() for selected in self.fixes.values())
        self.objective_box.configure(state="readonly" if can_inspect and self.trial_titles else "disabled")
        self.method_box.configure(state="readonly" if can_inspect and selection else "disabled")
        self.risk_box.state(["!disabled" if can_inspect and reviewed else "disabled"])
        self.confirmation.state(["!disabled" if self.task is None and (not self.experimental or reviewed)
                                 else "disabled"])
        self.preview_button.state(["!disabled" if can_inspect and selection else "disabled"])
        self.inspect_button.state(["!disabled" if can_inspect else "disabled"])
        self.repair_button.state(["!disabled" if can_repair else "disabled"])

    def start_inspect(self):
        self.source_changed()
        self.start(partial(inspect_slot, Path(self.source.get())), "Inspecting save…",
                   "Inspection complete.", lambda data: athra_hint(data[0]), self.set_trials)

    def set_trials(self, result):
        _, self.trial_titles, self.trials, self.source_hash = result
        titles = sorted(self.trial_titles)
        available = {obj for obj, _ in self.trials}
        self.objective_box.configure(values=titles)
        self.objective_box.set(next((t for t in titles if self.trial_titles[t] in available),
                                    titles[0] if titles else ""))
        self.objective_changed()

    def start_preview(self):
        selection = self.trial_selection()
        if not selection or self.task is not None:
            return
        self.method_changed()
        task = partial(prepare_trial, Path(self.source.get()), selection, self.source_hash)
        instructions = (f"{self.objective_box.get()} — {self.method_box.get()}\n"
                        f"After loading: {trial_action(*selection)}")
        self.start(task, "Checking changes…", "Preview ready.", instructions, self.set_preview)

    def set_preview(self, signature):
        self.preview = signature

    def start_repair(self):
        if self.repair_button.instate(["disabled"]):
            return
        self.suggest_output()
        if self.experimental:
            selection = self.trial_selection()
            if not selection or not self.preview:
                return
            task = partial(prepare_trial, Path(self.source.get()), selection, self.source_hash,
                           output=Path(self.destination.get()), preview=self.preview,
                           confirmed=self.confirmed.get() and self.risk.get())
            self.preview = None
            self.confirmed.set(False)
            self.risk.set(False)
            instructions = format_test_instructions((), (self.objective_box.get(), selection))
            self.start(task, "Verifying test ZIP…", "Test ZIP ready.", instructions)
            return
        fixes = [fix for fix, selected in self.fixes.items() if selected.get()]
        task = partial(recovery.repair_archive, Path(self.source.get()), Path(self.destination.get()),
                       fixes, confirm_earned=self.confirmed.get())
        self.start(task, "Verifying test ZIP…", "Test ZIP ready.", format_test_instructions(fixes))

    def start(self, operation, progress, success, instructions, on_success=None):
        if self.task is not None:
            return
        self.status.set(progress)
        self.show_report("")
        for widget in self.inputs:
            widget.state(["disabled"])
        self.tabs.tab(1 - self.tabs.index("current"), state="disabled")
        self.task = self.executor.submit(self.collect_result, operation, instructions)
        self.refresh()
        self.window.after(50, self.finish, success, on_success)

    @staticmethod
    def collect_report(operation, instructions=""):
        return RecoveryApp.collect_result(operation, instructions)[:2]

    @staticmethod
    def collect_result(operation, instructions):
        lines = []
        failure = None
        result = None
        try:
            result = operation(emit=lines.append)
            if callable(instructions):
                instructions = instructions(result)
        except recovery.SAVE_ERRORS as exc:
            lines.append(f"Stopped: {recovery.describe_save_error(exc)}")
            failure = "Could not complete the operation."
        except Exception:
            traceback.print_exc()
            lines.append("The operation ended unexpectedly. Check the source and destination before retrying.")
            failure = "Unexpected error."
        if not failure and instructions:
            lines = [instructions, "", "Technical report", "", *lines]
        return "\n".join(lines), failure, result

    def finish(self, success, on_success):
        if not self.task.done():
            self.window.after(50, self.finish, success, on_success)
            return
        report, failure, result = self.task.result()
        self.task = None
        self.tabs.tab(1 - self.tabs.index("current"), state="normal")
        for widget in self.inputs:
            widget.state(["!disabled"])
        if on_success and not failure:
            on_success(result)
        self.refresh()
        self.show_report(report)
        self.status.set(failure or success)

    def show_report(self, text):
        self.report.configure(state="normal")
        self.report.delete("1.0", "end")
        self.report.insert("1.0", text)
        self.report.see("1.0")
        self.report.configure(state="disabled")

    def close(self):
        if self.task is not None:
            self.status.set("Wait for the current operation to finish.")
            return
        self.executor.shutdown(wait=False)
        self.window.destroy()


def main():
    if tk is None:
        print("Tkinter is unavailable. Use a Python installation with Tcl/Tk to open the GUI.",
              file=sys.stderr)
        return 1
    if recovery is None:
        print("Keep tlc_recovery_gui.py and tlc_achievement_recovery.py in the same folder.",
              file=sys.stderr)
        return 1
    try:
        window = tk.Tk()
    except tk.TclError as exc:
        print(f"Could not open the graphical window: {exc}", file=sys.stderr)
        return 1
    RecoveryApp(window)
    window.mainloop()
    return 0


if __name__ == "__main__":
    sys.exit(main())
