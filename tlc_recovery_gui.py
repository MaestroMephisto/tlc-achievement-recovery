#!/usr/bin/env python3
"""Tk interface for offline TLC save inspection and recovery."""

from concurrent.futures import ThreadPoolExecutor
from functools import partial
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


def format_test_instructions(fixes):
    steps = [
        "What to do in the game",
        "",
        "1. Close the game. Extract the test ZIP separately. Move the current slot somewhere safe "
        "and put the complete test slot folder in Saves. Keep the test copy out of cloud saves.",
        "2. Start the game, load the test slot and follow the steps below.",
    ]
    for fix in fixes:
        steps.extend(("", REPAIR_LABELS[fix], IN_GAME_STEPS[fix]))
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
            text=("Use a ZIP of one backed-up save slot. Repairs cover the objectives listed below. "
                  "Restore your original slot after the in-game check."),
            wraplength=670,
        ).grid(row=0, column=0, sticky="w", pady=(0, 12))

        paths = ttk.Frame(form)
        paths.grid(row=1, column=0, sticky="ew")
        paths.columnconfigure(1, weight=1)
        self.source_entry = self.add_path(paths, 0, "Source ZIP", self.source, self.choose_source)
        self.add_path(paths, 1, "Test ZIP", self.destination, self.choose_destination)

        repairs = ttk.LabelFrame(form, text="Repairs to replay", padding=10)
        repairs.grid(row=2, column=0, sticky="ew", pady=(12, 8))
        repairs.columnconfigure((0, 1), weight=1)
        for index, (fix, selected) in enumerate(self.fixes.items()):
            button = ttk.Checkbutton(repairs, text=REPAIR_LABELS[fix], variable=selected)
            button.grid(row=index // 2, column=index % 2, sticky="w", padx=(0, 12), pady=2)
            self.inputs.append(button)
            selected.trace_add("write", self.reset_confirmation)

        confirmation = ttk.Checkbutton(
            form, text="I have already earned the selected objectives.", variable=self.confirmed,
        )
        confirmation.grid(row=3, column=0, sticky="w", pady=(0, 8))
        self.inputs.append(confirmation)

        actions = ttk.Frame(form)
        actions.grid(row=4, column=0, sticky="ew", pady=(0, 8))
        actions.columnconfigure(2, weight=1)
        self.inspect_button = ttk.Button(actions, text="Inspect save", command=self.start_inspect)
        self.inspect_button.grid(row=0, column=0, padx=(0, 8))
        self.repair_button = ttk.Button(actions, text="Create test ZIP", command=self.start_repair)
        self.repair_button.grid(row=0, column=1)
        ttk.Label(actions, textvariable=self.status).grid(row=0, column=2, sticky="e")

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
        self.suggest_output()
        self.reset_confirmation()

    def destination_changed(self, *_):
        self.suggested_destination = ""
        self.refresh()

    def suggest_output(self):
        if self.destination.get() not in ("", self.suggested_destination):
            return
        path = Path(self.source.get())
        name = ""
        if path.name:
            name = str(path.with_name(f"{path.stem}_TEST.zip"))
            number = 2
            while os.path.lexists(name):
                name = str(path.with_name(f"{path.stem}_TEST_{number}.zip"))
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
        can_repair = (can_inspect and bool(self.destination.get()) and self.confirmed.get()
                      and any(selected.get() for selected in self.fixes.values()))
        self.inspect_button.state(["!disabled" if can_inspect else "disabled"])
        self.repair_button.state(["!disabled" if can_repair else "disabled"])

    def start_inspect(self):
        task = partial(recovery.inspect_archive, Path(self.source.get()))
        self.start(task, "Inspecting save…", "Inspection complete.", athra_hint)

    def start_repair(self):
        self.suggest_output()
        fixes = [fix for fix, selected in self.fixes.items() if selected.get()]
        task = partial(recovery.repair_archive, Path(self.source.get()), Path(self.destination.get()),
                       fixes, confirm_earned=self.confirmed.get())
        self.start(task, "Verifying test ZIP…", "Test ZIP ready.", format_test_instructions(fixes))

    def start(self, operation, progress, success, instructions):
        if self.task is not None:
            return
        self.status.set(progress)
        self.show_report("")
        for widget in self.inputs:
            widget.state(["disabled"])
        self.task = self.executor.submit(self.collect_report, operation, instructions)
        self.refresh()
        self.window.after(50, self.finish, success)

    @staticmethod
    def collect_report(operation, instructions=""):
        lines = []
        failure = None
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
        return "\n".join(lines), failure

    def finish(self, success):
        if not self.task.done():
            self.window.after(50, self.finish, success)
            return
        report, failure = self.task.result()
        self.task = None
        for widget in self.inputs:
            widget.state(["!disabled"])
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
