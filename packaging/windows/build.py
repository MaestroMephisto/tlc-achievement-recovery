"""Build the portable Windows x64 app and its per-user MSI from a clean checkout."""

import argparse
from importlib.metadata import distribution
import json
from pathlib import Path
import platform
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
VERSION = json.loads((ROOT / "web/package.json").read_text(encoding="utf-8"))["version"]
STEM = f"TLC-Recovery-v{VERSION}-Windows-x64"
OUTPUT = ROOT / "dist" / f"release-v{VERSION}"
ICON = ROOT / "web/src/art/steam-client.ico"


def version_info():
    number = tuple(map(int, VERSION.split("."))) + (0,)
    info = {
        "CompanyName": "MaestroMephisto",
        "FileDescription": "TLC Achievement Recovery",
        "FileVersion": VERSION,
        "InternalName": "TLC-Recovery",
        "OriginalFilename": STEM + "-Portable.exe",
        "ProductName": "TLC Achievement Recovery",
        "ProductVersion": VERSION,
        "LegalCopyright": "Copyright © 2026 TLC Achievement Recovery contributors",
    }
    strings = ", ".join(f"StringStruct({k!r}, {v!r})" for k, v in info.items())
    return f"""VSVersionInfo(
        ffi=FixedFileInfo(filevers={number}, prodvers={number}, mask=63, flags=0,
                          OS=0x40004, fileType=1, subtype=0, date=(0, 0)),
        kids=[StringFileInfo([StringTable('040904b0', [{strings}])]),
              VarFileInfo([VarStruct('Translation', [1033, 1200])])])"""


def portable(work):
    version_file = work / "version.txt"
    version_file.write_text(version_info(), encoding="utf-8")
    options = [
        sys.executable, "-m", "PyInstaller", "--onefile", "--windowed", "--noupx",
        "--noconfirm", "--name", STEM + "-Portable", "--icon", ICON,
        "--distpath", OUTPUT, "--specpath", work, "--workpath", work,
        "--paths", ROOT, "--version-file", version_file,
    ]
    for pattern in ("desktop/art/*.png", "desktop/locales/*.json", "web/src/locales/shared/*.json",
                    "web/src/art/steam-client.ico", "web/src/base-layouts.json", "web/src/dlc-layouts.json",
                    "web/src/objectives.json", "web/src/steam-titles.json"):
        files = sorted(ROOT.glob(pattern))
        if not files:
            raise FileNotFoundError(pattern)
        for file in files:
            options.extend(["--add-data", f"{file}:{file.parent.relative_to(ROOT)}"])
    pyinstaller = distribution("pyinstaller")
    license_file = next(file for file in pyinstaller.files if file.name == "COPYING.txt")
    for notice in [ROOT / "LICENSE", Path(sys.base_prefix) / "LICENSE.txt", license_file.locate()]:
        options.extend(["--add-data", f"{notice}:licenses"])
    subprocess.run([*options, HERE / "launch.py"], cwd=ROOT, check=True)
    return OUTPUT / (STEM + "-Portable.exe")


def setup(wix, work, exe):
    license_file = work / "license.rtf"
    text = (ROOT / "LICENSE").read_text(encoding="utf-8").replace("\n", r"\par ")
    license_file.write_text(
        r"{\rtf1\ansi{\fonttbl{\f0 Segoe UI;}}\f0\fs19 "
        + rf"\b TLC Achievement Recovery v{VERSION}\b0\par "
        + r"Installs for your Windows account and adds a Start menu shortcut.\par\par "
        + r"The following license covers the project code. Ubisoft artwork, the game logo, "
        + r"the client icon and third-party components remain under their own terms.\par\par "
        + text + "}", encoding="ascii")
    obj = work / "setup.wixobj"
    msi = OUTPUT / (STEM + "-Setup.msi")
    subprocess.run([wix / "candle.exe", "-nologo", "-arch", "x64", f"-dVersion={VERSION}",
                    f"-dAppFile={exe}", f"-dIcon={ICON}", f"-dLicense={license_file}",
                    "-out", obj, HERE / "setup.wxs"], check=True)
    subprocess.run([wix / "light.exe", "-nologo", "-spdb", "-ext", "WixUIExtension",
                    "-cultures:en-us", "-out", msi, obj], check=True)
    return msi


def check(exe, work):
    sample = work / "sample"
    sample.mkdir()
    subprocess.run([sys.executable, ROOT / "web/e2e/synthetic_saves.py", "create", sample], check=True)
    subprocess.run([exe, "--check-bundle", sample / "synthetic-dlc.zip"], cwd=sample,
                   timeout=60, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--wix", type=Path, help="WiX 3.14.1 binaries folder. Omit for portable only.")
    args = parser.parse_args()
    if sys.platform != "win32" or platform.machine() != "AMD64" or sys.maxsize < 2**32:
        parser.error("Use 64-bit CPython on Windows x64.")
    OUTPUT.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp)
        exe = portable(work)
        check(exe, work)
        print(exe)
        if args.wix:
            print(setup(args.wix.resolve(), work, exe))
