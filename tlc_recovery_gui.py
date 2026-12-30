#!/usr/bin/env python3
"""Tk interface for offline TLC save inspection and recovery."""

from concurrent.futures import ThreadPoolExecutor
from functools import partial
import hashlib
import os
from pathlib import Path
import sys
import traceback

from tlc_language import (
    LANGUAGES, NAME_MODES, Translation, initial_language, initial_name_mode,
    remember_language, remember_name_mode, sort_key,
)

try:
    import tkinter as tk
    from tkinter import filedialog, ttk
except ImportError:
    tk = None
else:
    from desktop import theme

try:
    import tlc_achievement_recovery as recovery
except ModuleNotFoundError as exc:
    if exc.name != "tlc_achievement_recovery":
        raise
    recovery = None


def inspect_slot(source, *, emit):
    save = recovery.Save(source)
    pending = save.inspect(emit=emit)
    try:
        import tlc_trials
        from tlc_objective_catalog import load_catalog

        entries = load_catalog()["objectives"]
        dlc = tlc_trials.dlc_observations(save, [o for o in entries if o["category"] == "steam-dlc"])
        titles = {o["title"]: o["id"] for o in entries
                  if o["category"] == "steam-base" and o["coverage"] == "experimental"}
        pairs = tlc_trials.available_trials(save)
    except (ImportError, *recovery.SAVE_ERRORS) as exc:
        emit(recovery.describe_save_error(exc))
        titles, pairs, dlc = {}, [], {}
    return pending, titles, pairs, save.source_hash, dlc


def prepare_trial(source, selection, source_hash, *, emit, output=None, preview=None, confirmed=False):
    import tlc_trials

    save = recovery.Save(source)
    if save.source_hash != source_hash:
        raise recovery.SourceChangedError("Source ZIP changed. Inspect the save again.")
    changes = tlc_trials.apply_trial(save, *selection)
    signature = (selection, source_hash, hashlib.sha256(save.js).digest())
    if output is not None:
        recovery.require(confirmed and signature == preview, "Confirm and preview this method before writing.")
        save.write(output, emit=emit)
    else:
        for line in changes:
            emit(line)
    return signature


class RecoveryApp:
    def __init__(self, window, language=None, name_mode=None):
        self.tr = Translation(language or initial_language(), name_mode or initial_name_mode())
        self.labels = {}
        self.last_report = None
        self.status_key = "ready"
        self.window = window
        self.executor = ThreadPoolExecutor(max_workers=1)
        self.task = None
        self.source = tk.StringVar(window)
        self.destination = tk.StringVar(window)
        self.confirmed = tk.BooleanVar(window)
        self.advanced_confirmed = tk.BooleanVar(window)
        self.risk = tk.BooleanVar(window)
        self.experimental = False
        self.dlc = False
        self.base_ids = []
        self.dlc_records = {}
        self.trial_titles = {}
        self.trials = []
        self.method_choices = []
        self.source_hash = None
        self.invalidated_source = None
        self.preview = None
        self.status = tk.StringVar(window, self.tr["ready"])
        self.fixes = {fix: tk.BooleanVar(window) for fix in recovery.FIXES}
        self.suggested_destination = ""
        self.inputs = []

        window.title("TLC Achievement Recovery — MaestroMephisto")
        window.minsize(720, 600)
        self.fonts = theme.Fonts(window)
        scale = max(1, self.fonts.preferred / 13)
        width = min(round(1040 * scale), window.winfo_screenwidth() - 50)
        height = min(round(820 * scale), window.winfo_screenheight() - 95)
        self.fonts.fit(width, height)
        theme.apply_theme(window, self.fonts)
        window.geometry(f"{width}x{height}")
        window.protocol("WM_DELETE_WINDOW", self.close)
        window.columnconfigure(0, weight=1)
        window.rowconfigure(1, weight=1)
        self.banner = theme.Banner(window)
        form = ttk.Frame(window, padding=(22, 6, 22, 14))
        form.grid(row=1, column=0, sticky="nsew")
        form.columnconfigure(0, weight=1)
        form.rowconfigure(5, weight=1)

        header = self.banner.settings
        self.label(header, "language", style="Header.TLabel").grid(row=0, column=0, sticky="w", pady=(0, 3))
        self.language_box = ttk.Combobox(header, state="readonly", width=19, values=list(LANGUAGES.values()))
        self.language_box.set(LANGUAGES[self.tr.code])
        self.language_box.grid(row=1, column=0, sticky="ew")
        self.language_box.bind("<<ComboboxSelected>>", self.change_language)

        self.label(header, "achievementNames", style="Header.TLabel").grid(
            row=2, column=0, sticky="w", pady=(6, 3))
        self.name_box = ttk.Combobox(header, state="readonly", width=19)
        self.name_box.grid(row=3, column=0, sticky="ew")
        self.name_box.bind("<<ComboboxSelected>>", self.change_language)
        self.update_name_box()

        paths = ttk.Frame(form)
        paths.grid(row=1, column=0, sticky="ew")
        paths.columnconfigure(1, weight=1)
        self.source_entry = self.add_path(paths, 0, "source", self.source, self.choose_source)
        self.add_path(paths, 1, "target", self.destination, self.choose_destination)

        self.tabs = ttk.Notebook(form)
        self.tabs.grid(row=2, column=0, sticky="ew", pady=(10, 8))
        repairs = ttk.Frame(self.tabs, padding=10)
        self.tabs.add(repairs, text=self.tr["repairs"])
        repairs.columnconfigure((0, 1), weight=1)
        self.fix_buttons = {}
        for index, (fix, selected) in enumerate(self.fixes.items()):
            button = ttk.Checkbutton(repairs, text=self.tr.names[fix], variable=selected)
            button.grid(row=index // 2, column=index % 2, sticky="w", padx=(0, 12), pady=2)
            self.fix_buttons[fix] = button
            self.inputs.append(button)
            selected.trace_add("write", self.reset_confirmation)

        self.advanced_confirmation = self.label(repairs, "confirmAdvanced", ttk.Checkbutton,
                                                variable=self.advanced_confirmed)
        self.advanced_confirmation.grid(row=4, column=0, columnspan=2, sticky="w", pady=(4, 0))
        self.inputs.append(self.advanced_confirmation)
        self.advanced_confirmed.trace_add("write", self.refresh)

        self.trial_panels = []
        for caption in (self.tr["trials"], "DLC · Mask of Darkness"):
            panel = ttk.Frame(self.tabs, padding=10)
            self.tabs.add(panel, text=caption)
            panel.columnconfigure(1, weight=1)
            self.label(panel, "achievement").grid(row=0, column=0, sticky="w", padx=(0, 12))
            self.objective_box = ttk.Combobox(panel, state="readonly", height=12)
            self.objective_box.grid(row=0, column=1, sticky="ew")
            self.objective_box.bind("<<ComboboxSelected>>", self.objective_changed)
            self.label(panel, "method").grid(row=1, column=0, sticky="w")
            self.method_box = ttk.Combobox(panel, state="readonly")
            self.method_box.grid(row=1, column=1, sticky="ew", pady=5)
            self.method_box.bind("<<ComboboxSelected>>", self.method_changed)
            self.hint = ttk.Label(panel, style="Caption.TLabel", wraplength=width - 76)
            self.hint.grid(row=2, column=0, columnspan=2, sticky="w")
            self.risk_box = self.label(panel, "risk", ttk.Checkbutton, variable=self.risk)
            self.risk_box.grid(row=3, column=0, columnspan=2, sticky="w", pady=(4, 0))
            self.trial_panels.append((self.objective_box, self.method_box, self.hint, self.risk_box))
        self.select_panel()
        self.tabs.bind("<<NotebookTabChanged>>", self.tab_changed)
        self.confirmation = self.label(form, "confirm", ttk.Checkbutton, variable=self.confirmed)
        self.confirmation.grid(row=3, column=0, sticky="w", pady=(0, 8))
        self.inputs.append(self.confirmation)

        actions = ttk.Frame(form)
        actions.grid(row=4, column=0, sticky="ew", pady=(0, 8))
        actions.columnconfigure(3, weight=1)
        self.inspect_button = self.label(actions, "inspect", ttk.Button, command=self.start_inspect, style="Gold.TButton")
        self.inspect_button.grid(row=0, column=0, padx=(0, 8))
        self.preview_button = self.label(actions, "preview", ttk.Button, command=self.start_preview)
        self.preview_button.grid(row=0, column=1, padx=(0, 8))
        self.preview_button.grid_remove()
        self.repair_button = self.label(actions, "create", ttk.Button, command=self.start_repair, style="Gold.TButton")
        self.repair_button.grid(row=0, column=2)
        ttk.Label(actions, textvariable=self.status, style="Status.TLabel", wraplength=190).grid(
            row=0, column=3, sticky="e")

        report = self.label(form, "report", ttk.LabelFrame, padding=6)
        report.grid(row=5, column=0, sticky="nsew")
        report.columnconfigure(0, weight=1)
        report.rowconfigure(0, weight=1)
        self.report = tk.Text(
            report, width=70, height=9, wrap="word", font=self.fonts.normal,
            padx=10, pady=7, state="disabled", takefocus=True, relief="flat",
            background=theme.FIELD, foreground=theme.WHITE, selectbackground=theme.AQUA,
            selectforeground=theme.NIGHT, highlightbackground=theme.FIELD, highlightcolor=theme.AQUA,
            highlightthickness=1, spacing1=1,
        )
        self.report.tag_configure("heading", foreground=theme.AQUA, font=self.fonts.bold, spacing3=4)
        self.report.tag_configure("details", foreground=theme.MUTED, font=self.fonts.fixed)
        self.report.grid(row=0, column=0, sticky="nsew")
        scrollbar = ttk.Scrollbar(report, orient="vertical", command=self.report.yview)
        scrollbar.grid(row=0, column=1, sticky="ns")
        self.report.configure(yscrollcommand=scrollbar.set)
        self.intro = self.label(self.report, "intro", background=theme.FIELD, foreground=theme.MUTED,
                                wraplength=width - 110)
        self.intro.place(x=12, y=8)
        self.report.bind("<Configure>", lambda e: self.intro.configure(wraplength=max(1, e.width - 26)))

        self.source.trace_add("write", self.source_changed)
        self.destination.trace_add("write", self.destination_changed)
        self.confirmed.trace_add("write", self.refresh)
        self.risk.trace_add("write", self.refresh)
        self.refresh()
        window.bind("<Configure>", self.resize)
        self.source_entry.focus_set()

    def resize(self, event):
        if event.widget is not self.window:
            return
        self.fonts.fit(event.width, event.height)
        self.banner.resize(event.height < 720 or event.width < 850)
        for _, _, hint, _ in self.trial_panels:
            hint.configure(wraplength=event.width - 76)

    def label(self, parent, key, widget=ttk.Label, **options):
        control = widget(parent, text=self.tr[key], **options)
        self.labels[control] = key
        return control

    def update_name_box(self):
        tr = self.tr
        self.name_box.configure(values=(LANGUAGES[tr.code], tr["englishNames"], tr["bothNames"])
                                if tr.code != "en" else ("English",))
        self.name_box.current(NAME_MODES.index(tr.name_mode) if tr.code != "en" else 0)

    def change_language(self, *_):
        if self.task is not None:
            return
        lang = next(code for code, name in LANGUAGES.items() if name == self.language_box.get())
        mode = NAME_MODES[self.name_box.current()] if self.tr.code != "en" else self.tr.name_mode
        previous = self.tr
        if lang == previous.code and mode == previous.name_mode:
            return
        try:
            self.tr = Translation(lang, mode)
        except (OSError, ValueError, KeyError):
            self.language_box.set(LANGUAGES[self.tr.code])
            self.update_name_box()
            self.status.set(self.tr["missing"])
            return
        if lang != previous.code:
            remember_language(lang)
        if mode != previous.name_mode:
            remember_name_mode(mode)
        self.update_name_box()
        for widget, key in self.labels.items():
            widget.configure(text=self.tr[key])
        self.tabs.tab(0, text=self.tr["repairs"])
        self.tabs.tab(1, text=self.tr["trials"])
        for fix, widget in self.fix_buttons.items():
            widget.configure(text=self.tr.names[fix])
        # Only the display strings change. Keep the IDs, user choices and reviewed bytes.
        key = self.trial_titles.get(self.objective_box.get())
        index = self.method_box.current()
        self.populate_titles(self.trial_titles.values(), key)
        self.populate_methods(index)
        self.update_hint()
        self.refresh()
        self.render_report()

    def set_status(self, key):
        self.status_key = key
        self.status.set(self.tr[key])

    def add_path(self, parent, row, label, value, browse):
        self.label(parent, label).grid(row=row, column=0, sticky="w", padx=(0, 12), pady=3)
        entry = ttk.Entry(parent, textvariable=value, width=50)
        entry.grid(row=row, column=1, sticky="ew", pady=3)
        button = self.label(parent, "browse", ttk.Button, command=browse)
        if row == 0:
            button.configure(style="Gold.TButton")
        button.grid(row=row, column=2, padx=(8, 0), pady=3)
        self.inputs.extend((entry, button))
        return entry

    def reset_confirmation(self, *_):
        self.advanced_confirmed.set(False)
        self.confirmed.set(False)

    def source_changed(self, *_):
        self.base_ids = []
        self.dlc_records = {}
        self.trial_titles = {}
        self.trials = []
        self.method_choices = []
        self.source_hash = None
        self.objective_box.configure(values=())
        self.objective_box.set("")
        self.objective_changed()

    def select_panel(self):
        self.objective_box, self.method_box, self.hint, self.risk_box = self.trial_panels[int(self.dlc)]

    def tab_changed(self, *_):
        tab = self.tabs.index("current")
        if (self.experimental, self.dlc) == (tab != 0, tab == 2):
            return
        self.experimental, self.dlc = tab != 0, tab == 2
        if self.experimental:
            self.preview_button.grid()
            for value in self.fixes.values():
                value.set(False)
        else:
            self.preview_button.grid_remove()
        self.select_panel()
        self.populate_titles(self.dlc_records if self.dlc else self.base_ids)
        self.objective_changed()

    def trial_selection(self):
        if not self.experimental:
            return None
        index = self.method_box.current()
        return self.method_choices[index] if 0 <= index < len(self.method_choices) else None

    def populate_methods(self, index=0):
        key = self.trial_titles.get(self.objective_box.get())
        self.method_choices = [pair for pair in self.trials if pair[0] == key]
        self.method_box.configure(values=[self.tr[m] for _, m in self.method_choices])
        if self.method_choices:
            self.method_box.current(max(index, 0))
        else:
            self.method_box.set("")

    def objective_changed(self, *_):
        self.populate_methods()
        self.method_changed()

    def method_changed(self, *_):
        self.preview = None
        self.reset_confirmation()
        self.risk.set(False)
        self.suggest_output()
        self.show_report("")
        self.last_report = None
        self.set_status("ready")
        self.update_hint()
        self.refresh()

    def update_hint(self):
        selection = self.trial_selection()
        if self.source_hash is None:
            hint = "choose"
        elif not self.trial_titles:
            hint = "missing"
        elif self.dlc:
            key = self.trial_titles.get(self.objective_box.get())
            if not selection:
                hint = "dlcObserve" if key and (self.dlc_records.get(key) is None or key == "broken-mask") else "dlcNoTest"
            elif key == "the-dead-die-twice":
                hint = "dlcGeneral"
            else:
                hint = "dlcRisk"
        elif not selection:
            hint = "unavailable"
        else:
            obj, method = selection
            hint = "warning"
            if obj == "warrior-within":
                hint = "athra"
            elif obj == "cyras-last-hope":
                hint = "trialCyra"
            elif method == "counter":
                hint = "stat"
        message = self.tr[hint]
        if hint == "warning":
            evidence = self.tr.replay_report(*selection) or self.tr["trialUnconfirmed"]
            message = f"{evidence} {message}"
        self.hint.configure(text=message)
        if self.dlc and self.last_report is None:
            key = self.trial_titles.get(self.objective_box.get())
            if key:
                self.show_report(self.tr.dlc_report(key, self.dlc_records[key]))

    @property
    def zip_types(self):
        return [("ZIP", "*.zip"), (self.tr["all"], "*")]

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
        path = filedialog.askopenfilename(parent=self.window, title=self.tr["open"], filetypes=self.zip_types)
        if path:
            self.source.set(path)

    def choose_destination(self):
        path = Path(self.destination.get())
        chosen = filedialog.asksaveasfilename(
            parent=self.window, title=self.tr["save"],
            filetypes=self.zip_types, defaultextension=".zip",
            initialdir=str(path.parent), initialfile=path.name, confirmoverwrite=False,
        )
        if chosen:
            self.destination.set(chosen)

    def selected_repairs(self):
        fixes = [fix for fix, selected in self.fixes.items() if selected.get()]
        if "honorable-end" in fixes and (len(fixes) != 1 or not self.advanced_confirmed.get()):
            return []
        return fixes

    def refresh(self, *_):
        self.language_box.configure(state="readonly" if self.task is None else "disabled")
        self.name_box.configure(state="readonly" if self.task is None and self.tr.code != "en" else "disabled")
        can_inspect = self.task is None and bool(self.source.get())
        selection = self.trial_selection()
        reviewed = self.preview is not None and self.preview[:2] == (selection, self.source_hash)
        current = can_inspect and self.source.get() != self.invalidated_source
        can_repair = current and bool(self.destination.get()) and self.confirmed.get()
        if self.experimental:
            can_repair = can_repair and reviewed and self.risk.get()
        else:
            advanced = self.fixes["honorable-end"].get()
            ordinary = any(value.get() for key, value in self.fixes.items() if key != "honorable-end")
            for key, button in self.fix_buttons.items():
                conflict = ordinary if key == "honorable-end" else advanced
                button.state(["disabled" if self.task is not None or conflict else "!disabled"])
            if advanced:
                self.advanced_confirmation.grid()
            else:
                self.advanced_confirmation.grid_remove()
            can_repair = can_repair and bool(self.selected_repairs())
        self.objective_box.configure(state="readonly" if can_inspect and self.trial_titles else "disabled")
        self.method_box.configure(state="readonly" if can_inspect and selection else "disabled")
        self.risk_box.state(["!disabled" if can_inspect and reviewed else "disabled"])
        self.confirmation.state(["!disabled" if current and (not self.experimental or reviewed)
                                 else "disabled"])
        self.preview_button.state(["!disabled" if current and selection else "disabled"])
        self.inspect_button.state(["!disabled" if can_inspect else "disabled"])
        self.repair_button.state(["!disabled" if can_repair else "disabled"])

    def start_inspect(self):
        self.source_changed()
        self.start(partial(inspect_slot, Path(self.source.get())), "analyzing",
                   "analysisDone", lambda tr, data: tr.inspection(data), self.set_trials)

    def populate_titles(self, ids, current=None):
        self.trial_titles = {self.tr.names[key]: key for key in ids}
        titles = sorted(self.trial_titles, key=sort_key)
        available = {obj for obj, _ in self.trials}
        self.objective_box.configure(values=titles)
        title = self.tr.names.get(current) or next(
            (t for t in titles if self.trial_titles[t] in available), titles[0] if titles else "")
        self.objective_box.set(title)

    def set_trials(self, result):
        self.invalidated_source = None
        _, titles, self.trials, self.source_hash, self.dlc_records = result
        self.base_ids = list(titles.values())
        self.populate_titles(self.dlc_records if self.dlc else self.base_ids)
        self.objective_changed()

    def start_preview(self):
        selection = self.trial_selection()
        if not selection or self.task is not None:
            return
        self.method_changed()
        task = partial(prepare_trial, Path(self.source.get()), selection, self.source_hash)
        self.start(task, "checking", "previewReady", lambda tr, _: tr.preview(selection), self.set_preview)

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
            self.start(task, "preparing", "created", lambda tr, _: tr.instructions(trial=selection))
            return
        fixes = self.selected_repairs()
        if not fixes:
            return
        task = partial(recovery.repair_archive, Path(self.source.get()), Path(self.destination.get()),
                       fixes, confirm_earned=self.confirmed.get(), expected_hash=self.source_hash)
        self.start(task, "preparing", "created", lambda tr, _: tr.instructions(fixes))

    def start(self, operation, progress, success, instructions, on_success=None):
        if self.task is not None:
            return
        self.set_status(progress)
        self.show_report("")
        for widget in self.inputs:
            widget.state(["disabled"])
        for i in range(len(self.tabs.tabs())):
            if i != self.tabs.index("current"):
                self.tabs.tab(i, state="disabled")
        self.task = self.executor.submit(self.collect_result, operation)
        self.refresh()
        self.window.after(50, self.finish, success, on_success, instructions)

    @staticmethod
    def collect_result(operation):
        lines = []
        try:
            return lines, None, operation(emit=lines.append)
        except (ImportError, *recovery.SAVE_ERRORS) as exc:
            return lines, exc, None
        except Exception:
            traceback.print_exc()
            return lines, "unexpected", None

    def finish(self, success, on_success, instructions):
        if not self.task.done():
            self.window.after(50, self.finish, success, on_success, instructions)
            return
        lines, failure, result = self.task.result()
        self.task = None
        for i in range(len(self.tabs.tabs())):
            self.tabs.tab(i, state="normal")
        for widget in self.inputs:
            widget.state(["!disabled"])
        if on_success and not failure:
            on_success(result)
        if isinstance(failure, recovery.SourceChangedError):
            # Clearing the stale results must not turn a failed check into an uninspected repair.
            self.invalidated_source = self.source.get()
            self.source_changed()
        self.last_report = (lines, failure, result, instructions)
        self.set_status("operationFailed" if failure else success)
        self.refresh()
        self.render_report()

    def render_report(self):
        self.set_status(self.status_key)
        if self.last_report is None:
            return
        lines, failure, result, instructions = self.last_report
        details = [self.tr.technical(line) for line in lines]
        if failure == "unexpected":
            body = self.tr["unexpected"]
        elif failure:
            body = self.tr.error(failure)
            details.append(recovery.describe_save_error(failure))
        else:
            body = instructions(self.tr, result)
            if self.dlc and self.status_key == "analysisDone":
                key = self.trial_titles.get(self.objective_box.get())
                if key:
                    body = self.tr.dlc_report(key, self.dlc_records[key]) + "\n\n" + body
        if any(details):
            body += "\n\n" + self.tr["details"] + "\n\n" + "\n".join(filter(None, details))
        self.show_report(body)

    def show_report(self, text):
        self.report.configure(state="normal")
        self.report.delete("1.0", "end")
        self.report.insert("1.0", text)
        if text:
            self.report.tag_add("heading", "1.0", "1.end")
            details = self.report.search("\n\n" + self.tr["details"] + "\n\n", "1.0", stopindex="end")
            if details:
                self.report.tag_add("heading", f"{details} + 2 lines linestart", f"{details} + 2 lines lineend")
                self.report.tag_add("details", f"{details} + 4 lines linestart", "end")
        if text or self.source_hash is not None:
            self.intro.place_forget()
        else:
            self.intro.place(x=12, y=8)
        self.report.see("1.0")
        self.report.configure(state="disabled")

    def close(self):
        if self.task is not None:
            self.set_status("wait")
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
    try:
        RecoveryApp(window)
    except (OSError, KeyError, ValueError):
        from tkinter import messagebox
        window.withdraw()
        messagebox.showerror("TLC Achievement Recovery", "Extract the full project ZIP including desktop/ and web/src/.")
        window.destroy()
        return 1
    window.mainloop()
    return 0


if __name__ == "__main__":
    sys.exit(main())
