import assert from "node:assert/strict";
import test from "node:test";
import titles from "../src/steam-titles.json";
import { REPAIRS } from "../src/catalog";
import { LANGUAGES, localeFor, replayReport } from "../src/i18n";
import type { Language } from "../src/i18n";
import { CATALOG, combinedResult, validateCatalog } from "../src/objectives";
import type { Catalog } from "../src/objectives";
import { observeSave } from "../src/observations";
import { compatibleSelection, eligibleFix, saveProgress } from "../src/objective-selection";
import type { Analysis, Objective } from "../src/protocol";
import { suggestRecovery } from "../src/recovery-suggestions";

const TIME_SERVED = "6fd719fd24ad6de47bc239da093262fe";
const DEADLY_TRAP = "919117a1495873a4c821797d8e1d7259";
const TRUE_MOON = "bbc662da8c3f10c48b3e790a7f883314";

function step(id: number | string, state = "Ended", name = "Synthetic step") {
    return { m_saveID: id, m_elementName: name, m_currentState: state };
}

function quest(guid: string, name: string, elements: unknown[]) {
    return { m_GUID: guid, m_elementName: name, m_questElementsFlatList: elements };
}

function save(quests: unknown[], stats: unknown[] = []) {
    return JSON.stringify({ m_list: [{
        m_sceneName: "GameManager",
        m_entities: [{ m_frames: [
            { "@type": "Fixture.QuestSaveDataFrame", m_Data: quests },
            { "@type": "Fixture.GameStatsDataFrame", m_gameStatsSaves: stats },
        ] }],
    }] });
}

function observation(text: string, id: string) {
    const found = observeSave(text).find(item => item.objectiveId === id);
    assert.ok(found, "No observation for " + id);
    return found;
}

function reason(text: string, id: string) {
    const found = observation(text, id);
    return found.status === "unknown" ? found.reason : found.status;
}

const jailer = (elements: unknown[] = [step(0), step(1), step(2)]) =>
    quest(TIME_SERVED, "!Jailer Death Manager", elements);

test("covers the Steam base game, Steam DLC and indexed Ubisoft Core challenges", () => {
    const steam = CATALOG.objectives.filter(item => item.category === "steam-base");
    const core = CATALOG.objectives.filter(item => item.category === "ubisoft-core");
    const dlc = CATALOG.objectives.filter(item => item.category === "steam-dlc");
    assert.equal(steam.length, 29);
    assert.equal(dlc.length, 11);
    assert.equal(dlc.filter(item => item.coverage === "experimental").length, 8);
    assert.ok(dlc.every(item => !item.repairId));
    assert.equal(steam.filter(item => item.coverage === "supported").length, 6);
    assert.equal(steam.filter(item => item.coverage === "experimental").length, 23);
    assert.equal(core.length, 17);
    assert.deepEqual(core.filter(item => item.coverage === "supported").map(item => item.id).sort(),
        ["mixologist", "silver-claw"]);
    assert.equal(core.filter(item => item.coverage === "unknown" && !item.repairId && !item.profile).length, 15);
    assert.ok(core.some(item => item.id === "wak-wak-tisane"));
    assert.ok(!steam.some(item => item.id === "wak-wak-tisane"));
    assert.deepEqual(CATALOG.scope.included, ["steam-base", "steam-dlc", "ubisoft-core"]);
    for (const language of Object.keys(LANGUAGES) as Language[]) {
        const requirements = localeFor(language).coreRequirements;
        assert.deepEqual(Object.keys(requirements).sort(), core.map(item => item.id).sort());
        assert.ok(Object.values(requirements).every(requirement => requirement.trim()));
    }
    assert.equal(steam.filter(item => item.coverage === "experimental" && item.profile?.kind === "steps").length, 22);
    assert.ok(steam.filter(item => item.coverage === "experimental").every(item => !item.repairId));
    assert.equal(new Set(CATALOG.objectives.map(item => item.title)).size, 57);
});

test("references exactly the existing repairs", () => {
    const linked = CATALOG.objectives.filter(item => item.repairId !== undefined);
    assert.deepEqual(linked.map(item => [item.repairId, item.title]).sort(),
        REPAIRS.map(item => [item.id, item.title]).sort());
    for (const repair of REPAIRS) {
        const entry = linked.find(item => item.repairId === repair.id);
        assert.equal(entry?.category, repair.category === "Achievement" ? "steam-base" : "ubisoft-core");
    }
});

test("community reports cover only the two Steam web replays in every language", () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
        const dictionary = localeFor(language);
        assert.deepEqual(Object.keys(dictionary.replayReports).sort(), ["natural-resources", "time-served"]);
        for (const objectiveId of Object.keys(dictionary.replayReports)) {
            assert.match(replayReport({ objectiveId, method: "replay" }, dictionary) ?? "", /Steam/);
        }
        assert.equal(replayReport({ objectiveId: "time-served", method: "sequence" }, dictionary), undefined);
        assert.equal(replayReport({ objectiveId: "natural-resources", method: "condition" }, dictionary), undefined);
        assert.equal(replayReport({ objectiveId: "natural-resources", method: "counter" }, dictionary), undefined);
        assert.equal(replayReport({ objectiveId: "deadly-trap", method: "replay" }, dictionary), undefined);
    }
});

test("past evidence never changes coverage", () => {
    assert.equal(combinedResult("silver-claw"), "mixed");
    assert.equal(combinedResult("air-dancer"), "mixed");
    assert.equal(combinedResult("crystals"), "mixed");
    assert.equal(combinedResult("shock-trooper"), "succeeded");
    const combat = CATALOG.evidence.filter(item => item.trialId === "combat-rearm");
    assert.deepEqual(combat.map(item => item.objectiveId), ["air-dancer", "shock-trooper"]);
    assert.equal(combinedResult("time-served"), "structural-only");
    assert.equal(combinedResult("king-of-kings"), "none");

    const changed = structuredClone(CATALOG) as Catalog;
    changed.evidence.push({
        id: "synthetic-success", trialId: "synthetic", objectiveId: "time-served", sourceType: "player-playthrough",
        outcome: "succeeded", observation: "Synthetic",
    });
    const checked = validateCatalog(changed);
    assert.equal(combinedResult("time-served", checked), "succeeded");
    assert.equal(checked.objectives.find(item => item.id === "time-served")?.coverage, "experimental");
});

test("rejects catalogs that overstate coverage or point nowhere", () => {
    const mutations: ((catalog: Catalog) => void)[] = [
        catalog => { (catalog as { schemaVersion: number }).schemaVersion = 2; },
        catalog => { catalog.objectives.push(catalog.objectives[0]); },
        catalog => { catalog.objectives.find(item => item.id === "time-served")!.repairId = "time-served"; },
        catalog => { catalog.objectives.find(item => item.id === "time-served")!.coverage = "unknown"; },
        catalog => { catalog.objectives.find(item => item.id === "remember-me")!.coverage = "supported"; },
        catalog => { catalog.evidence[0].objectiveId = "missing-objective"; },
        catalog => { catalog.evidence[0].trialId = "private save.zip"; },
        catalog => { catalog.scope.included = ["steam-base", "steam-base"]; },
        catalog => { delete catalog.objectives.find(item => item.id === "air-dancer")!.repairId; },
        catalog => { catalog.evidence.find(item => item.sourceType === "structural-zip-check")!.outcome = "succeeded"; },
        catalog => {
            const profile = catalog.objectives.find(item => item.id === "time-served")!.profile;
            assert.ok(profile?.kind === "steps");
            profile.quest.name = "!Jailer Escape Management";
        },
    ];
    for (const mutate of mutations) {
        const changed = structuredClone(CATALOG) as Catalog;
        mutate(changed);
        assert.throws(() => validateCatalog(changed));
    }
});

test("observes candidate steps without claiming completion or an award", () => {
    const text = save([
        jailer(),
        quest(DEADLY_TRAP, "Synthetic trap", [step(1, "Started"), step(2, "Unavailable"), step(4, "Unavailable")]),
        quest(TRUE_MOON, "Synthetic moon", [step(27), step(29, "Started")]),
    ]);
    const served = observation(text, "time-served");
    assert.ok(served.status === "observed");
    assert.deepEqual(served.steps.map(item => [item.id, item.role, item.state]),
        [["1", "condition", "Ended"], ["2", "action", "Ended"]]);
    const trap = observation(text, "deadly-trap");
    assert.ok(trap.status === "observed");
    assert.deepEqual(trap.steps.map(item => item.state), ["Started", "Unavailable", "Unavailable"]);
    assert.equal(reason(text, "the-true-moon"), "observed");
    assert.equal(reason(text, "tools-of-a-prophet"), "missing-quest");
    assert.equal(reason(text, "the-end-of-time"), "missing-quest");
});

test("does not infer Time Served from Jailer Escape Management or a matching name", () => {
    const escape = quest("0".repeat(32), "!Jailer Escape Management", [step(0), step(1), step(2)]);
    assert.equal(reason(save([escape]), "time-served"), "missing-quest");
    const sameName = quest("1".repeat(32), "!Jailer Death Manager", [step(0), step(1), step(2)]);
    assert.equal(reason(save([sameName]), "time-served"), "missing-quest");
});

test("keeps missing, ambiguous and unreadable records unknown", () => {
    assert.equal(reason(save([]), "time-served"), "missing-quest");
    assert.equal(reason(save([jailer(), jailer()]), "time-served"), "ambiguous-quest");
    assert.equal(reason(save([jailer([step(1), step(2), step(2)])]), "time-served"), "ambiguous-step");
    assert.equal(reason(save([jailer([step(1)])]), "time-served"), "missing-step");
    assert.equal(reason(save([jailer([step(1), step("2")])]), "time-served"), "unreadable");
    assert.equal(reason(save([jailer([step(1), { m_saveID: 2 }])]), "time-served"), "unreadable");
    assert.equal(reason("{\"m_list\":[]}", "time-served"), "unreadable");
    assert.equal(reason("{\"m_list\":[]}", "tools-of-a-prophet"), "unreadable");
});

test("never maps Tools of a Prophet from a DLC MindBling record", () => {
    const dlc = quest("2".repeat(32), "!DLC MindBling Synthetic", [step(0), step(1), step(2)]);
    assert.deepEqual(observation(save([dlc]), "tools-of-a-prophet"),
        { objectiveId: "tools-of-a-prophet", status: "unknown", reason: "missing-quest" });
});

test("keeps neighboring 64-bit step IDs distinct", () => {
    const text = save([jailer([step(1), step(2), step("first"), step("second")])])
        .replace('"first"', "9007199254740992").replace('"second"', "9007199254740993");
    assert.equal(reason(text, "time-served"), "observed");
});

test("suggests a post-boss replay from one snapshot only when the death and award records match", () => {
    const root = step(0);
    const death = step(1, "Ended", "Jailer Death");
    const award = step(2, "Ended", "Achievement");
    const boss = jailer([root, death, award]);
    assert.deepEqual(suggestRecovery(observation(save([boss]), "time-served")), {
        method: "boss", targets: [{ id: "2", name: "Achievement", role: "action", state: "Ended" }],
    });
    assert.equal(suggestRecovery(observation(save([boss, boss]), "time-served")), undefined);
    assert.equal(suggestRecovery(observation(save([jailer([root, death, step(2)])]), "time-served")), undefined);
    const active = jailer([step(0, "Started"), step(1, "Started", "Jailer Death"), award]);
    assert.equal(suggestRecovery(observation(save([active]), "time-served"))?.method, "play");
    assert.equal(suggestRecovery(observation(save([jailer([root, death, step(2, "Started", "Achievement")])]),
        "time-served")), undefined);
});

test("only suggests rearming a counter when the candidate statistic is unique and reaches the threshold", () => {
    const questData = [quest(DEADLY_TRAP, "Synthetic trap", [step(0), step(1), step(2), step(4)])];
    const stat = { m_hashCodeStatData: -108326301, m_value: 5 };
    const read = (stats: unknown[]) => suggestRecovery(observation(save(questData, stats), "deadly-trap"));
    const suggestion = read([stat]);
    assert.equal(suggestion?.method, "counter");
    assert.ok(suggestion?.method === "counter");
    assert.deepEqual([suggestion.stat, suggestion.value, suggestion.restartAt], [stat.m_hashCodeStatData, "5", 4]);
    assert.deepEqual(suggestion.targets.map(target => target.id), ["1", "2", "4"]);
    assert.equal(read([]), undefined);
    assert.equal(read([stat, stat]), undefined);
    assert.equal(read([{ ...stat, m_value: 4 }]), undefined);
    assert.equal(read([{ ...stat, m_hashCodeStatData: 1 }]), undefined);
});

test("targets the final quest action when the recorded conversation has already finished", () => {
    const close = quest(TRUE_MOON, "Synthetic moon", [step(0), step(27), step(29)]);
    assert.deepEqual(suggestRecovery(observation(save([close]), "the-true-moon")), {
        method: "replay", targets: [{ id: "29", role: "action", name: "Synthetic step", state: "Ended" }],
    });
});

test("reads Warrior Within steps without counting normal play as a successful repair", () => {
    assert.equal(combinedResult("warrior-within"), "none");
    const text = save([quest("3".repeat(32), "!Silent Quest : Achievmeent WarriorWithin",
        [step(0), step(1, "Started", "Focus Synthetic")])]);
    const warrior = observation(text, "warrior-within");
    assert.ok(warrior.status === "observed");
    assert.deepEqual(warrior.steps, [{ id: "1", role: "named", name: "Focus Synthetic", state: "Started" }]);
});

test("observes only the known DLC GUID and treats its progress as a hypothesis", () => {
    const guid = "5a5755878765c154ba9d81b882f84e97";
    const memory = Array.from({ length: 16 }, (_, index) => step(index + 4));
    const page = save([quest(guid, "Synthetic DLC memory quest", [step(2), ...memory])]);
    const total = observation(page, "total-recall");
    assert.equal(total.status, "observed");
    assert.equal(saveProgress(undefined, total), "unknown");
    assert.equal(reason(save([quest("b".repeat(32), "!Memory_FindEveryMemoryFragment", memory)]), "total-recall"),
        "missing-quest");
    assert.equal(reason(save([quest(guid, "Synthetic DLC memory quest", [step(2), ...memory, step(4)])]), "total-recall"),
        "ambiguous-step");
});

test("separates local evidence, manual platform state and repair eligibility", () => {
    const objective: Objective = { id: "air-dancer", title: "Air Dancer", category: "Achievement", eligible: true };
    const analysis: Analysis = { slot: "Synthetic slot", snapshot: "100", active: "100", objectives: [objective], observations: [], trials: [] };
    assert.equal(saveProgress(objective), "complete");
    assert.equal(eligibleFix("air-dancer", "unknown", analysis), undefined);
    assert.equal(eligibleFix("air-dancer", "unlocked", analysis), undefined);
    assert.equal(eligibleFix("air-dancer", "locked", { ...analysis, snapshot: "99" }), undefined);
    assert.equal(eligibleFix("total-recall", "locked", analysis), undefined);
    assert.equal(eligibleFix("air-dancer", "locked", analysis), "air-dancer");
    const inconsistent: Objective = { ...objective, eligible: false, progress: {
        kind: "counter", stat: "29", target: 30, quest: "Ended", condition: "Ended",
    } };
    assert.equal(saveProgress(inconsistent), "unknown");
    assert.ok(!compatibleSelection(["air-dancer"], "honorable-end"));
    assert.ok(!compatibleSelection(["honorable-end"], "air-dancer"));
    assert.ok(compatibleSelection(["air-dancer"], "shock-trooper"));
});

test("all Steam titles have unique local names and Core challenges keep their own titles", () => {
    const steam = CATALOG.objectives.filter(o => o.category !== "ubisoft-core");
    assert.deepEqual(Object.keys(titles).sort(), steam.map(o => o.id).sort());
    assert.equal(new Set(Object.values(titles).map(row => row.api)).size, 40);
    for (const language of Object.keys(LANGUAGES) as Language[]) {
        const { titleFor } = localeFor(language);
        const names = steam.map(o => titleFor(o.id));
        assert.equal(new Set(names).size, 40);
        assert.ok(names.every(name => name.trim()));
        for (const o of CATALOG.objectives) {
            if (o.category === "ubisoft-core" || language === "en") assert.equal(titleFor(o.id, o.title), o.title);
        }
    }
    assert.equal(localeFor("it").titleFor("time-served"), "Ora d'aria");
});

test("English titles are independent of UI text and never duplicated or applied to Core", () => {
    const it = localeFor("it", "en");
    assert.equal(it.titleFor("time-served"), "Time Served");
    assert.equal(it.text.language, "Lingua");
    assert.equal(localeFor("it", "both").titleFor("time-served"), "Ora d'aria (Time Served)");
    assert.equal(localeFor("en", "both").titleFor("time-served"), "Time Served");
    assert.equal(localeFor("it", "both").titleFor("mixologist", "Mixologist"), "Mixologist");
});
