"""Generate browser-test artifacts using the same synthetic schema as the Python tests."""

from pathlib import Path
import sys
import zipfile


ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT), str(ROOT / "tests")]

from test_recovery import ACTIVE, blob, element, fixture, quest, write_fixture
from tlc_achievement_recovery import COUNTERS, Save


def create(directory):
    baseline = fixture()
    lower_count = fixture()
    stats = lower_count["m_list"][0]["m_entities"][0]["m_frames"][1]["m_gameStatsSaves"]
    _, _, air_stat, _ = COUNTERS["air-dancer"]
    next(stat for stat in stats if stat["m_hashCodeStatData"] == air_stat)["m_value"] = 31

    before = directory / "synthetic-base.zip"
    write_fixture(before, data=baseline, extra=[
        ("SaveSlot1/Save_101/PopSaveGameSlot1Index0.AlkSave", blob(lower_count)),
    ])
    write_fixture(directory / "synthetic-other.zip", data=lower_count)

    incomplete_stats = baseline["m_list"][0]["m_entities"][0]["m_frames"][1]["m_gameStatsSaves"]
    _, _, crystal_stat, _ = COUNTERS["crystals"]
    next(stat for stat in incomplete_stats if stat["m_hashCodeStatData"] == crystal_stat)["m_value"] = 9_999
    write_fixture(directory / "synthetic-incomplete.zip", data=baseline)

    candidate = fixture()
    quests = candidate["m_list"][0]["m_entities"][0]["m_frames"][0]["m_Data"]
    quests.append(quest("Synthetic Jailer", [
        element(0), element(4, "ContentSequenceOf_Synthetic Jailer"), element(1, "Jailer Death"),
        element(2, "Achievement"), element(3, ""),
    ], m_GUID="6fd719fd24ad6de47bc239da093262fe"))
    from test_trials import dlc_quest, synthetic_quest
    quests.append(synthetic_quest("natural-resources"))
    candidate["m_list"][0]["m_entities"][0]["m_frames"][1]["m_gameStatsSaves"].append(
        {"m_hashCodeStatData": 374574128, "m_value": 6})
    write_fixture(directory / "synthetic-candidate.zip", data=candidate)

    quests.append(dlc_quest("the-dead-die-twice"))
    write_fixture(directory / "synthetic-dlc.zip", data=candidate)


def verify_repair(original, repaired):
    with zipfile.ZipFile(original) as before, zipfile.ZipFile(repaired) as after:
        assert after.testzip() is None
        assert before.namelist() == after.namelist()
        assert before.comment == after.comment
        assert [name for name in before.namelist() if before.read(name) != after.read(name)] == [ACTIVE]
    _, _, air_stat, _ = COUNTERS["air-dancer"]
    assert Save(original).stat(air_stat)["m_value"] == 37
    assert Save(repaired).stat(air_stat)["m_value"] == 29


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["create", directory]:
            create(Path(directory))
        case ["verify", original, repaired]:
            verify_repair(Path(original), Path(repaired))
        case _:
            raise SystemExit("Expected create <directory> or verify <original> <repaired>")
