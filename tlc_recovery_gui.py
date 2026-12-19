#!/usr/bin/env python3
"""Tk interface for offline TLC save inspection and recovery."""

from concurrent.futures import ThreadPoolExecutor
from functools import partial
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
ZIP_TYPES = [("ZIP archive", "*.zip"), ("All files", "*")]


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

        window.title("TLC Achievement Recovery")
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
            text="Use a ZIP of one backed-up save slot. Restore your original slot after the in-game check.",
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
        self.destination.trace_add("write", self.refresh)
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
        path = Path(self.source.get())
        if self.destination.get() in ("", self.suggested_destination):
            self.suggested_destination = (
                str(path.with_name(f"{path.stem}_TEST.zip")) if path.name else ""
            )
            self.destination.set(self.suggested_destination)
        self.reset_confirmation()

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
        self.start(task, "Inspecting save…", "Inspection complete.")

    def start_repair(self):
        fixes = [fix for fix, selected in self.fixes.items() if selected.get()]
        task = partial(recovery.repair_archive, Path(self.source.get()), Path(self.destination.get()),
                       fixes, confirm_earned=self.confirmed.get())
        self.start(task, "Verifying test ZIP…", "Test ZIP ready.")

    def start(self, operation, progress, success):
        if self.task is not None:
            return
        self.status.set(progress)
        self.show_report("")
        for widget in self.inputs:
            widget.state(["disabled"])
        self.task = self.executor.submit(self.collect_report, operation)
        self.refresh()
        self.window.after(50, self.finish, success)

    @staticmethod
    def collect_report(operation):
        lines = []
        failure = None
        try:
            operation(emit=lines.append)
        except recovery.SAVE_ERRORS as exc:
            lines.append(f"Stopped: {recovery.describe_save_error(exc)}")
            failure = "Could not complete the operation."
        except Exception:
            traceback.print_exc()
            lines.append("The operation ended unexpectedly. Check the source and destination before retrying.")
            failure = "Unexpected error."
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
