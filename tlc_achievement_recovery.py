#!/usr/bin/env python3
"""Offline, experimental save repair for already-earned TLC achievements.

No third-party packages, network requests, account access or game files included.
Run --help. Always retain an untouched backup; output a disposable test ZIP.
The format and internal IDs are version-specific. Repairs validate the layout
of the records they modify.
"""
import argparse
import copy
import gzip
import hashlib
import io
import json
import os
import re
import stat
import struct
import sys
import tempfile
import unicodedata
import zipfile
import zlib
from pathlib import Path, PurePosixPath

# docs/SAVE_INVESTIGATION.md#envelope describes the three little-endian lengths.
# Two uint64 sizes end the outer header. A uint32 ends the inflated prefix.
HEADER = 1074
LENGTHS = 1058
JSON_START = 21
JSON_LENGTH = 17
MAX_ARCHIVE_BYTES = 128 * 1024**2
MAX_MEMBER_BYTES = 128 * 1024**2
MAX_EXPANDED_ZIP_BYTES = 256 * 1024**2
MAX_SAVE_BYTES = 64 * 1024**2
MAX_ZIP_ENTRIES = 4096
MAX_POINTER_BYTES = 4096
MAX_MEMBER_PATH_LENGTH = 1024
MAX_MEMBER_PATH_DEPTH = 32
WINDOWS_RESERVED = re.compile(r"CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|(?:COM|LPT)[1-9¹²³]", re.IGNORECASE)
COUNTERS = {
    "air-dancer": ("!AirDancer_KillNMEInTheAir", 5, 871282877, 30),
    "shock-trooper": ("!Fearless_DoOpportunityAttacks", 4, -1031447560, 20),
    "crystals": ("!SpoilOfWar_EarnCrystals", 5, 459411207, 10000),
}
BOSSES = {
    "maneater": "!MANTICORE MANAGEMENT",
    "parallel-universe": "!QUEST1002_Silent_Achievement_CorruptedSargon",
}
CRAB = "!Giant Crab Boss Management"
WARRIORS = ("!Lost Warrior Bomberman Death", "!Lost Warrior Tower")
ATHRA = "!Silent Quest : Achievmeent WarriorWithin"
LW = "I guerrieri smarriti"
# The quest has a localized name. Its persistent GUID is the primary identifier.
LW_GUID = "76cc870c18c33c74e861dc0cb0de6131"
LW_ALL = "!ALL LW DEAD"
LW_FOREST = "!LOST WARRIOR HYR AUT MANAGEMENT"
SPAWNERS = {
    "crab": ("CIT_DEP02_05_crabboss_Design", 742099620),
    "depths": ("CIT_DEP_13_LostWarrior_Design", -2040978),
    "tower": ("NEC_TOW_07_Lost_Warrior_Design", -1288573194),
}
FIXES = tuple(COUNTERS) + tuple(BOSSES) + ("silver-claw", "mixologist", "honorable-end")
POTIONS = tuple(f"GearUpgrade_PotionHealingEffect_PackShop{i}" for i in (1, 2, 3))
TAGS = {f"QuestItem_DogTagLostWarrior_{i:02d}" for i in range(1, 9)} | {
    "QuestItem_DogTagLostWarrior_Ardashir"
}

class RecoveryError(Exception):
    pass

class SourceChangedError(RecoveryError):
    """The ZIP at the selected path no longer matches the inspected bytes."""

SAVE_ERRORS = (RecoveryError, KeyError, IndexError, ValueError, TypeError, AttributeError,
               OSError, EOFError, OverflowError, RecursionError, zipfile.BadZipFile,
               struct.error, zlib.error)

def describe_save_error(error):
    if isinstance(error, KeyError):
        return f"Missing required save field or record: {error.args[0]}"
    if isinstance(error, (IndexError, TypeError, AttributeError)):
        return "Unexpected structure in a required save record"
    return str(error)

def require(condition, message):
    if not condition:
        raise RecoveryError(message)

def item_amount(item):
    value = item["m_itemAmount"]
    # JSON booleans compare equal to 0 and 1 in Python.
    require(type(value) in (int, float), "Expected a numeric save value")
    return value

def one(seq, predicate, label):
    matches = [item for item in seq if item is not None and predicate(item)]
    require(len(matches) == 1, f"Expected exactly one {label}; found {len(matches)}")
    return matches[0]

def encoded(obj, *, ensure_ascii=False):
    return json.dumps(obj, ensure_ascii=ensure_ascii, separators=(",", ":"), allow_nan=False).encode("utf-8")

def json_object(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs), "Duplicate JSON object key")
    return obj

def reject_json_constant(value):
    raise RecoveryError(f"Unsupported JSON constant: {value}")

def decode_json(data):
    return json.loads(data.decode("utf-8"), object_pairs_hook=json_object,
                      parse_constant=reject_json_constant)

def quest_elements(quest):
    elements = quest["m_questElementsFlatList"]
    by_id = {}
    for element in elements:
        save_id = element["m_saveID"]
        require(type(save_id) is int and save_id not in by_id, "Invalid or duplicate quest element ID")
        by_id[save_id] = element
    return by_id

def state(element, status, wait=False, log="NotStarted", count=0):
    fields = dict(m_currentState=status, m_waitForCondition=wait, m_logInfoState=log,
                  m_currentCount=count)
    require(fields.keys() <= element.keys(), "Unexpected quest element layout")
    element.update(fields)

def read_snapshot(path):
    require(path.is_file(), "Input must be a regular ZIP file")
    with path.open("rb") as stream:
        require(os.fstat(stream.fileno()).st_size <= MAX_ARCHIVE_BYTES, "Input ZIP too large")
        snapshot = stream.read(MAX_ARCHIVE_BYTES + 1)
    require(len(snapshot) <= MAX_ARCHIVE_BYTES, "Input ZIP too large")
    return snapshot

def archive_names(archive):
    infos = archive.infolist()
    require(len(infos) <= MAX_ZIP_ENTRIES, "Too many ZIP members")
    require(sum(info.file_size for info in infos) <= MAX_EXPANDED_ZIP_BYTES, "Expanded ZIP too large")
    # Track implicit parent directories to catch conflicts on Windows and macOS.
    directories, files, explicit = {}, set(), set()
    for info in infos:
        name = info.orig_filename
        require("\\" not in name, "ZIP uses backslashes as path separators. "
                "Recreate it with File Explorer, PowerShell 7 or 7-Zip")
        is_directory = info.is_dir()
        parts = (name[:-1] if is_directory else name).split("/")
        require(len(name) <= MAX_MEMBER_PATH_LENGTH and len(parts) <= MAX_MEMBER_PATH_DEPTH,
                "ZIP member path too long or deep")
        require(name == info.filename and all(
            part and not part.endswith((".", " "))
            and not any(ord(c) < 32 or c in ':*?"<>|' for c in part)
            and not WINDOWS_RESERVED.fullmatch(part.split(".", 1)[0].rstrip())
            for part in parts), "Unsafe archive path")
        kind = stat.S_IFMT(info.external_attr >> 16)
        require(kind in (0, stat.S_IFDIR if is_directory else stat.S_IFREG)
                and not info.external_attr & 0x400, "Unsupported ZIP member type")
        require(not info.flag_bits & 1 and info.compress_type in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED),
                "Unsupported ZIP compression or encryption")
        require(info.file_size <= MAX_MEMBER_BYTES, "ZIP member too large")
        require(not is_directory or info.file_size == 0, "Invalid ZIP directory entry")
        normalized = tuple(unicodedata.normalize("NFC", part.casefold()) for part in parts)
        require(normalized not in explicit, "Duplicate or case-conflicting archive paths")
        explicit.add(normalized)
        for depth in range(1, len(parts) + int(is_directory)):
            parent = normalized[:depth]
            spelling = tuple(parts[:depth])
            require(parent not in files and directories.setdefault(parent, spelling) == spelling,
                    "Conflicting archive directory paths")
        if not is_directory:
            require(normalized not in directories, "Archive file conflicts with a directory")
            files.add(normalized)
    return archive.namelist()

def read_member(archive, info):
    with archive.open(info) as member:
        contents = member.read(info.file_size + 1)
    require(len(contents) == info.file_size, "ZIP member size does not match")
    return contents

def without_zip64_extra(extra):
    fields = []
    offset = 0
    while offset + 4 <= len(extra):
        field_id, length = struct.unpack_from("<HH", extra, offset)
        end = offset + 4 + length
        require(end <= len(extra), "Malformed ZIP extra field")
        if field_id != 0x0001:
            fields.append(extra[offset:end])
        offset = end
    fields.append(extra[offset:])
    return b"".join(fields)

def unpack_save(blob):
    require(len(blob) > HEADER + 10 and blob[HEADER:HEADER+4] == b"\x1f\x8b\x08\x00",
            "Unknown AlkSave layout or unsupported gzip flags")
    expanded, compressed = struct.unpack_from("<QQ", blob, LENGTHS)
    require(JSON_START <= expanded <= MAX_SAVE_BYTES and compressed == len(blob) - HEADER,
            "Invalid AlkSave header sizes")
    decoder = zlib.decompressobj(wbits=31)
    raw = decoder.decompress(blob[HEADER:], expanded + 1)
    require(len(raw) == expanded and decoder.eof and not decoder.unused_data,
            "Gzip stream does not match the AlkSave header")
    require(struct.unpack_from("<I", raw, JSON_LENGTH)[0] == len(raw) - JSON_START,
            "JSON length does not match")
    return raw

class Save:
    def __init__(self, path):
        self.path = Path(path)
        self.snapshot = read_snapshot(self.path)
        self.source_hash = hashlib.sha256(self.snapshot).digest()
        with zipfile.ZipFile(io.BytesIO(self.snapshot)) as archive:
            names = archive_names(archive)
            pointer = one(names, lambda n: bool(re.fullmatch(
                r"(?:[^/]+/)*SaveSlot[123]/lastSavedFolder\.txt", n)), "SaveSlot pointer")
            pointer_info = archive.getinfo(pointer)
            require(pointer_info.file_size <= MAX_POINTER_BYTES, "SaveSlot pointer too large")
            timestamp = read_member(archive, pointer_info).decode("utf-8-sig").strip()
            require(timestamp.isascii() and timestamp.isdecimal(), "Invalid save timestamp")
            slot = pointer.rsplit("/", 1)[0]
            prefix = f"{slot}/Save_{timestamp}/"
            self.name = one(names, lambda n: n.startswith(prefix) and bool(re.fullmatch(
                r"PopSaveGameSlot\d+Index0\.AlkSave", n[len(prefix):])), "current .AlkSave")
            self.blob = read_member(archive, archive.getinfo(self.name))
        self.raw = unpack_save(self.blob)
        self.js = self.raw[JSON_START:]
        self.data = decode_json(self.js)
        self.levels = self.data["m_list"]
        manager = one(self.levels, lambda l: l["m_sceneName"] == "GameManager", "GameManager")
        frames = one(manager["m_entities"], lambda e: "m_frames" in e, "manager entity")["m_frames"]
        self.quest_frame = one(frames, lambda f: f.get("@type", "").endswith("QuestSaveDataFrame"),
                               "quest frame")
        self.stat_frame = one(frames, lambda f: f.get("@type", "").endswith("GameStatsDataFrame"),
                              "statistics frame")
        entities = one(self.levels, lambda l: l["m_sceneName"] == "EntitiesManager", "EntitiesManager")
        components = [d for e in entities["m_entities"] for f in e.get("m_frames", [])
                      for d in f.get("m_dataList", [])]
        self.player = one(components, lambda d: "m_progression" in d, "player progression")["m_progression"]
        self.changes = []

    def quest(self, name):
        return one(self.quest_frame["m_Data"],
                   lambda q: q.get("m_GUID") == LW_GUID if name == LW else q.get("m_elementName") == name,
                   name)

    def stat(self, h):
        return one(self.stat_frame["m_gameStatsSaves"], lambda s: s["m_hashCodeStatData"] == h,
                   f"stat {h}")

    def elements(self, name):
        return quest_elements(self.quest(name))

    def change(self, previous, current, label):
        # Preserve text outside the target. Count both compact encodings so
        # a second match with escaped Unicode cannot make the patch ambiguous.
        before = encoded(previous)
        count = self.js.count(before)
        escape_unicode = False
        if not before.isascii():
            escaped = encoded(previous, ensure_ascii=True)
            escaped_count = self.js.count(escaped)
            count += escaped_count
            if escaped_count:
                before, escape_unicode = escaped, True
        require(count == 1, f"Cannot locate unique exact record: {label}. Stop.")
        after = encoded(current, ensure_ascii=escape_unicode)
        require(before != after, f"No changes for {label}")
        self.js = self.js.replace(before, after, 1)
        self.changes.append(label)

    def complete_quest(self, q):
        es = list(quest_elements(q).values())
        require(es and es[0]["m_saveID"] == 0 and es[0]["m_currentState"] == "Ended",
                f"{q['m_elementName']} is not recorded as completed")
        return es

    def counter(self, label):
        # The quest has its own count. Changing the global statistic alone failed in play.
        name, seq, h, threshold = COUNTERS[label]
        q = self.quest(name)
        es = self.complete_quest(q)
        require(all(e["m_currentState"] == "Ended" for e in es), "Counter quest not fully ended")
        require({e["m_saveID"] for e in es} == set(range(seq + 1)), "Unexpected counter quest structure")
        stat = self.stat(h)
        value = stat["m_value"]
        require(type(value) in (int, float) and value >= threshold,
                f"Recorded counter below earned threshold {threshold}")
        old = copy.deepcopy(q)
        for e in es:
            i = e["m_saveID"]
            state(e, "Started" if i in (0, 1, seq) else "Unavailable",
                  i in (1, seq), "Started" if i == 1 else "NotStarted",
                  threshold - 1 if i == 1 else 0)
        self.change(old, q, name)
        old = copy.deepcopy(stat)
        stat["m_value"] = threshold - 1
        self.change(old, stat, f"stat {h} -> {threshold - 1}")

    def replay_actions(self, name, first_action=2):
        # Keep the recorded defeat. Reopen the follow-up actions so the game can replay them.
        q = self.quest(name)
        es = self.complete_quest(q)
        require(q["m_isSilent"] and all(e["m_currentState"] == "Ended" for e in es),
                "Expected completed silent quest")
        require(es[1]["m_elementName"].startswith("ContentSequenceOf_") and
                es[2]["m_saveID"] == 1 and "death" in es[2]["m_elementName"].lower(),
                "Unexpected enemy manager sequence")
        # Root, sequence and death condition cannot stand in for an action.
        require(any(e["m_saveID"] == first_action for e in es[3:]), "Missing action")
        old = copy.deepcopy(q)
        for index, e in enumerate(es):
            i = e["m_saveID"]
            if index in (0, 1):
                state(e, "Started")
            elif i == first_action:
                state(e, "DataNotLoaded")
            elif index >= 3 and i > first_action:
                state(e, "Unavailable")
        self.change(old, q, f"replay {name}")

    def rearm_death(self, name):
        q = self.quest(name)
        es = self.complete_quest(q)
        require(q["m_isSilent"] and all(e["m_currentState"] == "Ended" for e in es)
                and es[1]["m_elementName"].startswith("ContentSequenceOf_") and
                es[2]["m_saveID"] == 1 and "death" in es[2]["m_elementName"].lower(),
                f"Unexpected death sequence: {name}")
        old = copy.deepcopy(q)
        for index, e in enumerate(es):
            state(e, "Started" if index < 3 else "Unavailable",
                  index in (1, 2), "Started" if index == 2 else "NotStarted")
        self.change(old, q, f"rearm {name}")

    def spawner(self, key, reset=False):
        scene, guid = SPAWNERS[key]
        level = one(self.levels, lambda l: l["m_sceneName"] == scene, scene)
        e = one(level["m_entities"], lambda e: e["m_objectGUID"] == guid, f"spawner {guid}")
        frames = e.get("m_frames")
        frame = frames[0] if isinstance(frames, list) and frames else None
        require(isinstance(frame, dict) and isinstance(frame.get("m_dataList"), list),
                "Unexpected spawner frame layout")
        data = frame["m_dataList"]
        wave = data[1] if len(data) > 1 else None
        require(isinstance(wave, dict), "Unexpected spawner wave component layout")
        if reset:
            require({"m_data", "m_isComplete"} <= wave.keys()
                    and isinstance(wave.get("@type"), str)
                    and wave["@type"].endswith("GameplayElementActionSaveData"),
                    "Unexpected spawner wave component layout")
        spawners = wave.get("m_data")
        require(isinstance(spawners, list) and spawners and isinstance(spawners[0], dict),
                "Unexpected spawner wave data layout")
        sp = spawners[0]
        require(isinstance(sp.get("@type"), str) and "WaveSpawner" in sp["@type"],
                "Unexpected wave spawner type")
        if not reset:
            return sp
        activation = data[2] if len(data) > 2 else None
        require(isinstance(activation, dict) and {"m_isActive", "m_isComplete"} <= activation.keys()
                and isinstance(activation.get("@type"), str) and activation["@type"].endswith("GPEActivationSaveData"),
                "Unexpected spawner activation layout")
        fields = dict(m_unitsData=[], m_availableSpawnIndexes=[0], m_indicesToSpawn=[0],
                      m_CurrentUnitsAliveCount=0, m_CurrentSpawnCount=0, m_IsWaveCleared=False,
                      m_CurrentSpawnIndex=0, m_RespawnPossibleTime=0, m_LastTimeStamp=0,
                      m_InitialDelayDone=False, m_WaitRespawnPossible=False, m_isFinished=False)
        require(fields.keys() <= sp.keys(), "Unexpected wave spawner fields")
        counts = sp["m_CurrentSpawnCount"], sp.get("m_MaxUnitsAlivePossible")
        require(sp["m_IsWaveCleared"] is True
                and all(type(value) in (int, float) and value == 1 for value in counts)
                and sp["m_unitsData"] == [],
                f"{scene} is not a recorded one-enemy victory")
        old = copy.deepcopy(e)
        sp.update(fields)
        wave["m_isComplete"] = False
        activation["m_isActive"] = True
        activation["m_isComplete"] = False
        self.change(old, e, f"respawn {scene}")

    def potion(self):
        # Restore every purchase together so the player progression, inventory and shop agree.
        u = self.player["m_playerUpgradeProgressionData"]
        require(u["m_potionEffectUpgrades"] == 3, "Potion efficiency is not already maxed")
        inv = self.player["m_playerInventoryProgressionData"]
        mage = one([e for l in self.levels for e in l["m_entities"]],
                   lambda e: e.get("m_objectGUID") == 2102073558, "Mage vendor")
        vendor = mage["m_frames"][0]["m_dataList"][2]["m_inventoryStateInfoData"]
        records = [one(inv["m_inventory"], lambda r: r["m_itemType"] == item, item) for item in POTIONS]
        stock = [one(vendor["m_items"], lambda r: r["m_itemType"] == item, f"shop {item}") for item in POTIONS]
        require(all(item_amount(r) == 1 for r in records)
                and all(item_amount(r) == 0 for r in stock), "Unexpected potion items or stock")
        refunds = []
        for item, amount in (("Crystal", 1950), ("CollectorToken", 1)):
            r = one(inv["m_inventory"], lambda r: r["m_itemType"] == item, item)
            refunds.append((r, item_amount(r) + amount))
        # Refund the price of the three already-purchased upgrades exactly.
        old = copy.deepcopy(u)
        u["m_potionEffectUpgrades"] = 0
        self.change(old, u, "potion efficiency 3 -> 0")
        old = copy.deepcopy(inv)
        for r in records:
            r["m_itemAmount"] = 0
        for r, amount in refunds:
            r["m_itemAmount"] = amount
        inv["m_newItems"] = [i for i in inv["m_newItems"] if i not in POTIONS]
        self.change(old, inv, "return three purchases and exact refund")
        old = copy.deepcopy(vendor)
        for r in stock:
            r["m_itemAmount"] = 1
        self.change(old, vendor, "restore three Mage stock items")

    def honorable(self):
        # Respawning alone duplicated insignias. The tested copy coordinates the quest stage,
        # the two encounters and the recorded insignias.
        q = self.quest(LW)
        es = self.complete_quest(q)
        byid = {e["m_saveID"]: e for e in es}
        require(set(byid) == set(range(33)) and byid[4]["m_elementName"] == "Display UI"
                and byid[26]["m_elementName"] == "Check death 1 Lost Warrio / success"
                and byid[26]["m_currentState"] == "Ended", "Unexpected Lost Warriors quest layout")
        inv = self.player["m_playerInventoryProgressionData"]
        tags = [r for r in inv["m_inventory"] if r["m_itemType"] in TAGS]
        require(len(tags) == len(TAGS) and {r["m_itemType"] for r in tags} == TAGS
                and all(item_amount(r) >= 1 for r in tags),
                "This experimental repair requires all warriors AND the general already defeated")
        old = copy.deepcopy(q)
        for i, e in byid.items():
            if i in (0, 32):
                state(e, "Started")
            elif i in (1, 2, 3, 4):
                continue
            elif i == 5:
                state(e, "DataNotLoaded")
            else:
                state(e, "Unavailable")
        self.change(old, q, "temporary rollback of Lost Warriors side quest")
        q = self.quest(LW_ALL)
        es = self.complete_quest(q)
        require({e["m_saveID"] for e in es} == set(range(5))
                and es[-1]["m_elementName"] == "Check death all Lost Warrios",
                "Unexpected all-warriors gate")
        old = copy.deepcopy(q)
        for e in es:
            i = e["m_saveID"]
            state(e, "Started" if i in (0, 4) else ("DataNotLoaded" if i == 1 else "Unavailable"))
        self.change(old, q, "rearm all-warriors gate")
        self.replay_actions(LW_FOREST, first_action=4)
        for name in WARRIORS:
            self.rearm_death(name)
        for key in ("depths", "tower"):
            self.spawner(key, reset=True)
        old = copy.deepcopy(inv)
        for r in tags:
            r["m_itemAmount"] = 0
        inv["m_newItems"] = [i for i in inv["m_newItems"] if i not in TAGS]
        self.change(old, inv, "temporarily clear eight insignias and general's insignia")

    def repair(self, fix):
        if fix in COUNTERS:
            self.counter(fix)
        elif fix in BOSSES:
            self.replay_actions(BOSSES[fix])
        elif fix == "silver-claw":
            self.rearm_death(CRAB)
            self.spawner("crab", reset=True)
        elif fix == "mixologist":
            self.potion()
        elif fix == "honorable-end":
            self.honorable()
        else:
            raise RecoveryError("Unknown repair")

    def inspect(self, emit=print):
        emit(f"Active save: {PurePosixPath(self.name).parent.name}")
        emit("Read-only assessment; 'Ended' is an internal state, NOT confirmation of a platform award.")
        for fix, (name, seq, h, threshold) in COUNTERS.items():
            try:
                es = self.elements(name)
                emit(f"{fix:20} stat={self.stat(h)['m_value']}/{threshold}; "
                     f"quest={es[0]['m_currentState']}; condition={es[1]['m_currentState']}; "
                     f"condition count={es[1]['m_currentCount']}")
            except (RecoveryError, KeyError) as err:
                emit(f"{fix:20} unavailable: {describe_save_error(err)}")
        for fix, name in list(BOSSES.items()) + [("honorable-end", LW), ("silver-claw", CRAB)]:
            try:
                emit(f"{fix:20} quest={self.elements(name)[0]['m_currentState']}")
            except (RecoveryError, KeyError) as err:
                emit(f"{fix:20} unavailable: {describe_save_error(err)}")
        try:
            efficiency = self.player["m_playerUpgradeProgressionData"]["m_potionEffectUpgrades"]
            emit(f"{'mixologist':20} potion efficiency={efficiency}/3")
        except (KeyError, TypeError) as err:
            emit(f"{'mixologist':20} unavailable: {describe_save_error(err)}")
        try:
            es = self.elements(ATHRA)
            pending = [e["m_elementName"] for e in es.values()
                       if e["m_elementName"].startswith("Focus ") and e["m_currentState"] != "Ended"]
            emit("Warrior Within: non-ended Athra conditions: " + (", ".join(pending) or "none"))
            return tuple(pending)
        except (RecoveryError, KeyError) as err:
            emit(f"Warrior Within unavailable: {describe_save_error(err)}")

    def write(self, output, emit=print):
        output = Path(output)
        require(output.resolve() != self.path.resolve() and not os.path.lexists(output),
                "Output must be a NEW path; refusing to overwrite")
        require(self.changes, "No changes")
        require(encoded(decode_json(self.js)) == encoded(self.data), "Unexpected JSON mismatch")
        raw = self.raw[:JSON_LENGTH] + struct.pack("<I", len(self.js)) + self.js
        require(len(raw) <= MAX_SAVE_BYTES, "Repaired save too large")
        gz = gzip.compress(raw, compresslevel=6, mtime=0)
        require(gz[3] == 0, "Unsupported output gzip flags")
        gz = self.blob[HEADER:HEADER+10] + gz[10:]
        patched = self.blob[:LENGTHS] + struct.pack("<QQ", len(raw), len(gz)) + gz
        require(unpack_save(patched) == raw, "Gzip verification failed")
        # Stage privately next to the destination. A hard link publishes the
        # verified file atomically and fails if anything already owns that name.
        temporary = tempfile.TemporaryDirectory(prefix=".tlc-recovery-", dir=output.parent)
        try:
            staged = Path(temporary.name) / "verified.zip"
            with zipfile.ZipFile(io.BytesIO(self.snapshot)) as src:
                with zipfile.ZipFile(staged, "x") as dst:
                    dst.comment = src.comment
                    for info in src.infolist():
                        original = read_member(src, info)
                        member = copy.copy(info)
                        contents = original
                        if info.filename == self.name:
                            member.extra = without_zip64_extra(info.extra)
                            contents = patched
                        dst.writestr(member, contents)
                require(staged.stat().st_size <= MAX_ARCHIVE_BYTES, "Output ZIP too large")
                with zipfile.ZipFile(staged) as dst:
                    require(src.namelist() == archive_names(dst) and src.comment == dst.comment,
                            "ZIP member list or comment changed")
                    for info in src.infolist():
                        expected = patched if info.filename == self.name else read_member(src, info)
                        actual = read_member(dst, dst.getinfo(info.filename))
                        require(actual == expected, "ZIP verification failed")
            require(patched != self.blob, "Active save did not change")
            if hashlib.sha256(read_snapshot(self.path)).digest() != self.source_hash:
                raise SourceChangedError("Input changed unexpectedly")
            try:
                os.link(staged, output)
            except FileExistsError as exc:
                raise RecoveryError("Output must be a NEW path; refusing to overwrite") from exc
            except OSError as exc:
                raise RecoveryError(f"Cannot publish ZIP; use a writable local folder supporting hard links: {exc}") from exc
        finally:
            try:
                temporary.cleanup()
            except OSError as exc:
                emit(f"WARNING: Could not remove temporary save files in {temporary.name}: {exc}")
        for label in self.changes:
            emit(f"  changed: {label}")
        emit(f"Verified disposable test archive: {output}")
        emit("Keep the original. Verify the platform award(s), then restore the original.")

def inspect_archive(source, *, emit=print):
    return Save(source).inspect(emit=emit)

def repair_archive(source, output, fixes, *, confirm_earned, emit=print, expected_hash=None):
    require(confirm_earned, "Pass --confirm-earned only for objectives you already earned")
    require(fixes, "Select at least one repair")
    require(len(fixes) == len(set(fixes)), "Duplicate repair")
    save = Save(source)
    if expected_hash is not None and save.source_hash != expected_hash:
        raise SourceChangedError("Source ZIP changed. Inspect the save again.")
    for fix in fixes:
        save.repair(fix)
    save.write(output, emit=emit)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    view = sub.add_parser("inspect", help="read-only internal evidence")
    view.add_argument("input", type=Path)
    p = sub.add_parser("repair", help="produce a NEW disposable ZIP")
    p.add_argument("input", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("--fix", choices=FIXES, nargs="+", required=True)
    p.add_argument("--confirm-earned", action="store_true",
                   help="confirm you already legitimately earned these objectives")
    args = parser.parse_args()
    try:
        if args.command == "inspect":
            inspect_archive(args.input)
        else:
            repair_archive(args.input, args.output, args.fix, confirm_earned=args.confirm_earned)
    except SAVE_ERRORS as exc:
        print("STOP:", describe_save_error(exc), file=sys.stderr)
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
