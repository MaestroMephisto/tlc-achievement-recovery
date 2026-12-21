import assert from "node:assert/strict";
import test from "node:test";
import { CATALOG } from "../src/objectives";
import { applyTrial, availableTrials } from "../src/trials";

// Construct a synthetic quest by ID. Values unrelated to a given trial must survive exactly.
const bosses = [
    "king-of-kings", "snake-in-the-sand", "the-end-of-time", "time-served",
    "the-forest-trespasser", "the-storm-master", "fists-and-arrows", "the-white-lion",
];
const records: Record<string, [number, Record<number, string>]> = {
    "a-warriors-end": [32, { 15: "CHECK ARDASHIR DEATH", 8: "Achievement" }],
    "the-true-moon": [33, { 27: "Check End Conv TOW", 29: "Achievement" }],
    "written-in-the-sand": [101, { 25: "UI Notif Quest End", 30: "Achievement" }],
    "cyras-last-hope": [3, { 1: "trophie" }],
    "spectre-of-the-seas": [3, {}],
    "deadly-trap": [5, { 1: "Condiition_DeadlyTrap_KillNMYInSpikes", 2: "Stat_DeadlyTrap_KillNMYInSpikes", 4: "Stat_DeadlyTrap_KillNMYInSpikes" }],
    "natural-resources": [5, { 1: "Condition_ShinyRocks_CollectOre", 2: "Stats_ShinyRocks_CollectOre_End", 4: "Stats_ShinyRocks_CollectOre_Loop" }],
    betrayal: [4, { 2: "Achievement_Betrayal_KillNMYWithWarpedOne" }],
    "blessing-of-shamshir": [6, { 2: "ActionStats_SharpTool", 4: "Check_SharpTool_Bow", 5: "Check_SharpTool_Sword" }],
    "charitable-soul": [13, { 2: "Stats_CharitableSoul_CompleteEverySideQuest" }],
    "elixir-of-gods": [4, { 2: "Stats_Soltice_HoamaFragments" }],
    "glory-of-faravahar": [4, { 2: "Stats_Wisdom_TheNecklaceFullyUpgraded" }],
    "tools-of-a-prophet": [4, { 2: "Stat_Scholar_CollectAllStoneOfKnowledge" }],
    "tree-of-life": [12, { 2: "Stats_TreeOfLife_SomaHead" }],
    "warrior-within": [14, { 2: "Stat_WarriorWithin_UsedAllZoneAbiliies", 9: "Focus Anti Air" }],
};
for (const id of bosses) {
    records[id] = [id === "fists-and-arrows" ? 12 : id === "the-white-lion" ? 10 : 4, { 1: "Boss Death", 2: "Achievement" }];
}

function syntheticQuest(id: string) {
    const [seq, labels] = records[id];
    const profile = CATALOG.objectives.find(o => o.id === id)?.profile;
    assert.ok(profile && profile.kind !== "unmapped");
    return {
        m_GUID: profile.kind === "steps" ? profile.quest.guid : "7efa1c3aa35d06e4dadc41202128c94d",
        m_elementName: profile.quest.name ?? "Fixture",
        m_isSilent: bosses.includes(id) || seq === 3,
        m_questElementsFlatList: Array.from({ length: seq + 1 }, (_, index) => ({
            m_saveID: index, m_currentState: "Ended", m_waitForCondition: false, m_currentCount: 0,
            m_logInfoState: "NotStarted", m_elementName: index === seq ? "ContentSequenceOf_Test"
                : labels[index] ?? (id === "warrior-within" && index >= 4 ? "Focus " + index : ""),
        })),
    };
}

function save(...quests: ReturnType<typeof syntheticQuest>[]) {
    return JSON.stringify({ m_list: [
        { m_sceneName: "GameManager", m_entities: [{ m_frames: [
            { "@type": "Fixture.QuestSaveDataFrame", m_Data: quests },
            { "@type": "Fixture.GameStatsDataFrame", m_gameStatsSaves: [
                { m_hashCodeStatData: -108326301, m_value: 5 }, { m_hashCodeStatData: 374574128, m_value: 6 },
            ] },
        ] }] },
        { m_sceneName: "EntitiesManager", m_entities: [{ m_frames: [{ m_dataList: [{ m_progression: {} }] }] }] },
    ] });
}

function steps(text: string) {
    return JSON.parse(text).m_list[0].m_entities[0].m_frames[0].m_Data[0].m_questElementsFlatList;
}

test("all 23 base achievements outside the six established ZIP repairs have distinct, scoped trial outputs", () => {
    const ids = CATALOG.objectives.filter(o => o.category === "steam-base" && !o.repairId).map(o => o.id);
    assert.deepEqual(ids.sort(), Object.keys(records).sort());
    const all = save(...ids.map(syntheticQuest));
    const trials = availableTrials(all);
    assert.equal(trials.length, 48);
    for (const id of ids) {
        const original = save(syntheticQuest(id));
        const outputs = new Set<string>();
        for (const trial of trials.filter(t => t.objectiveId === id)) {
            const result = applyTrial(original, trial);
            assert.notEqual(result.text, original);
            outputs.add(result.text);
            const changed = steps(result.text);
            assert.equal(changed[0].m_currentState, "Started");
            if (bosses.includes(id)) assert.deepEqual(changed[1], steps(original)[1]);
            if (id === "a-warriors-end") assert.deepEqual(changed.slice(14, 32), steps(original).slice(14, 32));
            if (id === "written-in-the-sand") assert.deepEqual(changed.slice(34, 101), steps(original).slice(34, 101));
            if (trial.method === "surge") {
                assert.equal(changed[9].m_currentState, "Started");
                assert.equal(changed[9].m_waitForCondition, true);
                for (const i of [4, 5, 6, 7, 8, 10, 11, 12, 13]) assert.deepEqual(changed[i], steps(original)[i]);
            }
        }
        assert.equal(outputs.size, ["deadly-trap", "natural-resources"].includes(id) ? 3 : 2, id);
    }
});

test("a completed kill with a stuck follow-up still allows a targeted replay", () => {
    const quest = syntheticQuest("time-served");
    const q = quest.m_questElementsFlatList;
    q[0].m_currentState = q[4].m_currentState = "Started";
    q[2].m_currentState = q[3].m_currentState = "Unavailable";
    const original = save(quest);
    const trials = availableTrials(original);
    assert.deepEqual(trials, [{ objectiveId: "time-served", method: "replay" }]);
    const updated = steps(applyTrial(original, trials[0]).text);
    assert.equal(updated[2].m_currentState, "DataNotLoaded");
    assert.deepEqual(updated[1], q[1]);
});

test("reopens the completed wrapper of an unloaded award and never offers identical variants", () => {
    const quest = syntheticQuest("time-served");
    const q = quest.m_questElementsFlatList;
    q[2].m_currentState = "DataNotLoaded";
    q[3].m_currentState = "Unavailable";
    const original = save(quest);
    const trials = availableTrials(original);
    assert.deepEqual(trials, [{ objectiveId: "time-served", method: "replay" }]);
    const updated = steps(applyTrial(original, trials[0]).text);
    assert.equal(updated[0].m_currentState, "Started");
    assert.deepEqual(updated[1], q[1]);
    assert.deepEqual(updated[2], q[2]);
    assert.deepEqual(updated[3], q[3]);
    q[0].m_currentState = q[4].m_currentState = "Started";
    assert.deepEqual(availableTrials(save(quest)), []);
    q[0].m_currentState = q[4].m_currentState = q[2].m_currentState = "Ended";
    assert.deepEqual(availableTrials(save(quest)), trials);
});

test("open checks can be refreshed without skipping an unfinished condition or raising progress", () => {
    const quest = syntheticQuest("natural-resources");
    const q = quest.m_questElementsFlatList;
    q[0].m_currentState = q[1].m_currentState = q[5].m_currentState = "Started";
    q[1].m_currentCount = 2;
    q[1].m_waitForCondition = true;
    q[2].m_currentState = "Unavailable";
    const original = save(quest);
    const trials = availableTrials(original);
    assert.deepEqual(trials, [{ objectiveId: "natural-resources", method: "refresh" }]);
    const updated = steps(applyTrial(original, trials[0]).text);
    assert.equal(updated[1].m_currentCount, 2);
    assert.equal(updated[1].m_currentState, "DataNotLoaded");
    assert.deepEqual(updated[2], q[2]);
    assert.throws(() => applyTrial(original, { objectiveId: "natural-resources", method: "counter" }));
});

test("a quest with a malformed field or missing sequence never enables a write", () => {
    const quest = syntheticQuest("time-served");
    const q = quest.m_questElementsFlatList;
    Object.assign(q[2], { m_waitForCondition: 1 });
    assert.deepEqual(availableTrials(save(quest)), []);
    q[2].m_waitForCondition = false;
    q[4].m_elementName = "Other step";
    assert.deepEqual(availableTrials(save(quest)), []);
});

test("DLC general offers two separate unnamed steps only after the recorded fight and quest", () => {
    const quest = {
        m_GUID: "932bddfd89d65ad46b08040afa81c8fa", m_elementName: "DLC quest", m_isSilent: false,
        m_isAnAchievement: false,
        m_questElementsFlatList: Array.from({ length: 31 }, (_, i) => ({
            m_saveID: i, m_currentState: "Ended", m_waitForCondition: false, m_currentCount: 0,
            m_logInfoState: "NotStarted", m_elementName: ({
                0: "DLC quest", 11: "Defeat Uvishka", 13: "Player Enter Level", 14: "Wait end of Cin in HUB",
                15: "Display UI Quest Ended", 21: "Player Enter Level DLC", 30: "ContentSequenceOf_DLC quest",
            } as Record<number, string>)[i] ?? "",
        })),
    };
    const original = save(quest);
    const trials = availableTrials(original);
    assert.deepEqual(trials.map(t => t.method), ["dlcAfterBoss", "dlcQuestEnd"]);
    for (const [i, trial] of trials.entries()) {
        const updated = steps(applyTrial(original, trial).text);
        const before = quest.m_questElementsFlatList;
        const target = i ? 16 : 12;
        assert.equal(updated[target].m_currentState, "DataNotLoaded");
        for (let k = 1; k < 30; k++) if (k !== target) assert.deepEqual(updated[k], before[k]);
    }
    assert.deepEqual(availableTrials(save(quest, quest)), []);
    quest.m_questElementsFlatList[11].m_currentState = "Started";
    assert.throws(() => applyTrial(save(quest), trials[0]));
    assert.deepEqual(availableTrials(save(quest)), []);
});
