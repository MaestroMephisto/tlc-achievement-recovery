"""Entry point for the Windows packages."""

import sys
from pathlib import Path

from tlc_recovery_gui import RecoveryApp, inspect_slot, main, prepare_trial, tk


def check_bundle(sample):
    """Check the packaged UI and data against the synthetic DLC fixture, without writing a save."""
    from tlc_language import LANGUAGES, Translation

    window = tk.Tk()
    window.withdraw()
    app = RecoveryApp(window, "en", "local")
    try:
        window.update_idletasks()
        if not all(app.banner.scenes + app.banner.titles + [app.banner.ornament]):
            return 2
        if not all(Translation(code, "both").names["time-served"] for code in LANGUAGES):
            return 3
        _, titles, trials, source_hash, dlc = inspect_slot(sample, emit=lambda line: None)
        if len(titles) != 23 or len(dlc) != 11:
            return 4
        for key in ("time-served", "the-dead-die-twice"):
            method = next((pair for pair in trials if pair[0] == key), None)
            if not method:
                return 5
            changes = []
            prepare_trial(sample, method, source_hash, emit=changes.append)
            if not changes:
                return 6
        return 0
    finally:
        app.close()


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--check-bundle":
        sys.exit(check_bundle(Path(sys.argv[2])))
    sys.exit(main())
