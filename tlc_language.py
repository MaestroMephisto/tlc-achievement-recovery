"""Offline desktop strings. Steam names and gameplay instructions are shared with the web UI."""
import json
import locale
import os
from pathlib import Path
import sys
import unicodedata
from zipfile import BadZipFile

LANGUAGES = {"en": "English", "it": "Italiano", "fr": "Français", "de": "Deutsch", "es": "Español"}
NAME_MODES = ("local", "en", "both")
ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web" / "src"
CORE = {"silver-claw": "The Silver Claw (Ubisoft Core)", "mixologist": "Mixologist (Ubisoft Core)"}


def system_language():
    if sys.platform == "win32":
        import ctypes
        code = locale.windows_locale.get(ctypes.windll.kernel32.GetUserDefaultUILanguage(), "")
        if code:
            return code.split("_")[0]
    try:
        return (locale.getlocale()[0] or "").split("_")[0]
    except (ValueError, locale.Error):
        return "en"


def preference_file():
    directory = os.getenv("APPDATA" if sys.platform == "win32" else "XDG_CONFIG_HOME")
    return (Path(directory) if directory else Path.home() / ".config") / "TLC-Recovery" / "language.txt"


def initial_name_mode():
    try:
        mode = preference_file().with_name("titles.txt").read_text(encoding="utf-8").strip()
        if mode in NAME_MODES:
            return mode
    except (OSError, UnicodeError, RuntimeError):
        pass
    return "local"


def initial_language():
    try:
        saved = preference_file().read_text(encoding="utf-8").strip()
        if saved in LANGUAGES:
            return saved
    except (OSError, UnicodeError, RuntimeError):
        pass
    language = system_language().lower().replace("-", "_").split("_")[0]
    return language if language in LANGUAGES else "en"


def remember_name_mode(mode):
    if mode in NAME_MODES:
        _store(mode, "titles.txt")


def remember_language(code):
    if code in LANGUAGES:
        _store(code, "language.txt")


def _store(code, filename):
    try:
        path = preference_file().with_name(filename)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(code, encoding="utf-8")
    except (OSError, RuntimeError):
        pass  # The selector also works without write access.


def sort_key(title):
    return "".join(c for c in unicodedata.normalize("NFD", title.casefold())
                   if not unicodedata.combining(c))


class Translation:
    def __init__(self, code, name_mode="local"):
        self.name_mode = name_mode if name_mode in NAME_MODES else "local"
        self.code = code if code in LANGUAGES else "en"
        filename = self.code + ".json"

        def read(path):
            return json.loads(path.read_text(encoding="utf-8"))

        shared = read(WEB / "locales" / "shared" / filename)
        self.text = {**shared["text"], **read(ROOT / "desktop" / "locales" / filename)}
        self.text.update(shared["dlcMethods"])
        self.steps = shared["steps"]
        self.actions = shared["trialActions"]
        self.replay_reports = shared["replayReports"]
        titles = read(WEB / "steam-titles.json")
        self.names = {key: self._title(row) for key, row in titles.items()}
        self.steam_names = {row["en"]: self.names[key] for key, row in titles.items()}
        self.names.update(CORE)

    def _title(self, row):
        local = row[self.code]
        if self.name_mode == "en":
            return row["en"]
        if self.name_mode == "both" and local != row["en"]:
            return f"{local} ({row['en']})"
        return local

    def __getitem__(self, key):
        return self.text[key]

    def replay_report(self, objective, method):
        return self.replay_reports.get(objective) if method == "replay" else None

    def action(self, objective, method):
        if method in ("replay", "sequence") or method.startswith("dlc"):
            return self["trialLoad"]
        if method == "surge":
            return self["trialSurge"]
        return self.actions.get(objective, self["trialRepeat"])

    def instructions(self, fixes=(), trial=None):
        steps = [self["inGameHeading"], "", "1. " + self["install"], "2. " + self["loadTest"]]
        for fix in fixes:
            steps.extend(("", self.names[fix], self.steps[fix]))
        if trial:
            label = self["reportedReplay" if self.replay_report(*trial) else "coverageExperimental"]
            steps.extend(("", f"{self.names[trial[0]]} ({label})", self.action(*trial)))
        steps.extend(("", "3. " + self["restore"]))
        return "\n".join(steps)

    def preview(self, selection):
        key, method = selection
        return f"{self.names[key]} — {self[method]}\n{self['after']}: {self.action(*selection)}"

    def inspection(self, result):
        pending, titles, all_pairs, _, dlc = result
        pairs = [(k, m) for k, m in all_pairs if k not in dlc]
        lines = [self["assessment"]]
        if titles:
            lines.append(self["available"].format(n=len(pairs), count=len({k for k, _ in pairs}),
                                                   total=len(titles)))
        else:
            lines.append(self["missing"])
        if dlc:
            lines.append(self["dlcCount"].format(n=len(all_pairs)-len(pairs), total=len(dlc)))
        if pending:
            lines.extend(("", self.names["warrior-within"], self.steps["warrior-within"]))
            if "Focus Anti Air" in pending:
                lines.append(self["trialSurge"])
        return "\n".join(lines)

    def dlc_report(self, key, records):
        lines = [self.names[key], self["assessment"]]
        if records is None:
            lines.append(self["dlcObserve"])
        elif not records:
            lines.append(self["dlcNoTest"])
        else:
            lines.append("")
            for step, name, state in records:
                label = self.text.get("state" + state, state)
                lines.append(f"#{step} {name or '—'} · {label}")
        return "\n".join(lines)

    def error(self, exc):
        detail = str(exc)
        if "refusing to overwrite" in detail:
            return self["overwrite"]
        if "ZIP changed" in detail or "Input changed" in detail:
            return self["replaced"]
        if isinstance(exc, BadZipFile) or "SaveSlot pointer" in detail:
            return self["badzip"]
        if isinstance(exc, OSError) or "Cannot publish ZIP" in detail:
            return self["io"]
        if isinstance(exc, ImportError) or "trial catalog" in detail:
            return self["missing"]
        if "Trial unavailable" in detail:
            return self["unavailable"]
        return self["invalid"]

    def technical(self, line):
        """Keep raw save keys and diagnostic details available for troubleshooting."""
        if line.startswith("  changed: "):
            title, _, method = line.removeprefix("  changed: ").partition(" / ")
            if title in self.steam_names and method in self.text:
                return f"{self['changed']}: {self.steam_names[title]} · {self[method]}"
        for prefix, key in (("Active save: ", "active"), ("Verified disposable test archive: ", "verified"),
                            ("  changed: ", "changed")):
            if line.startswith(prefix):
                return self[key] + ": " + line[len(prefix):]
        if line.startswith(("Read-only assessment;", "Keep the original.")):
            return ""
        if line.startswith("Warrior Within: non-ended Athra conditions: "):
            pending = line.split(": ", 2)[-1]
            return self["athraNone"] if pending == "none" else self["athraMissing"] + ": " + pending
        if line.startswith("Warrior Within unavailable:"):
            return self["athraUnavailable"] + " " + line.partition(": ")[2]
        key, _, content = line.partition(" ")
        if key in self.names:
            for field, label in (("stat", "progressStat"), ("quest", "progressQuest"),
                                 ("condition count", "progressConditionCount"), ("condition", "progressCondition"),
                                 ("potion efficiency", "progressPotion")):
                content = content.replace(field + "=", self[label] + "=")
            for state in ("Ended", "Started", "Unavailable"):
                content = content.replace("=" + state, "=" + self["state" + state])
            return self.names[key] + " · " + content.strip().replace("unavailable:", self["stateUnavailable"] + ":")
        return line
