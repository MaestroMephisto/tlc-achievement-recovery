import assert from "node:assert/strict";
import test from "node:test";
import { compareSaves } from "../src/compare.ts";

function save(...scenes: object[]) {
    return Object.assign(Object.create(null), { m_list: scenes });
}

function scene(name: string, guid: string | undefined, ...entities: object[]) {
    return { m_sceneName: name, m_sceneGUID: guid, m_entities: entities };
}

function entity(guid: number | undefined, ...frames: object[]) {
    return { m_objectGUID: guid, m_frames: frames };
}

function quest(name: string, guid: string | undefined, ...steps: object[]) {
    return { m_elementName: name, m_GUID: guid, m_questElementsFlatList: steps };
}

function step(id: number, name: string, state: string, count = 0) {
    return { m_saveID: id, m_elementName: name, m_currentState: state, m_currentCount: count };
}

function quests(...entries: object[]) {
    return { "@type": "Fixture.QuestSaveDataFrame", m_Data: entries };
}

function stat(hash: number, value: unknown) {
    return { m_hashCodeStatData: hash, m_value: value };
}

function stats(...entries: object[]) {
    return { "@type": "Fixture.GameStatsDataFrame", m_gameStatsSaves: entries };
}

function item(type: string, amount: number) {
    return { m_itemType: type, m_itemAmount: amount };
}

test("uses scene, entity, frame, quest, element and signed statistic keys across reordering", () => {
    const unrelated = scene("Elsewhere", "else", entity(10, stats(stat(12, 1))));
    const otherEntity = entity(20, quests(quest("Unchanged", undefined, step(0, "Start", "Started"))));
    const left = save(scene("Manager", "scene", entity(10,
        quests(
            quest("Trial", "quest", step(0, "Open", "Started"), step(1, "Win", "Started", 2)),
            quest("Other", undefined, step(0, "Open", "Ended")),
        ),
        stats(stat(-1031447560, 9007199254740993n), stat(42, { value: 3, token: "3.0" })),
    ), otherEntity), unrelated);
    const right = save(unrelated, scene("Localized Manager", "scene", otherEntity, entity(10,
        stats(stat(42, 3), stat(-1031447560, 9007199254740994n)),
        quests(
            quest("Other", undefined, step(0, "Open", "Ended")),
            quest("Localized Trial", "quest", step(1, "Win", "Ended", 3), step(0, "Open", "Started")),
        ),
    )));
    const { changes, warnings } = compareSaves(left, right);
    assert.deepEqual(warnings, []);
    assert.deepEqual(changes.map(({ category, before, after }) => [category, before, after]), [
        ["Statistics", "9007199254740993", "9007199254740994"],
        ["Quests", "2", "3"],
        ["Quests", "Started", "Ended"],
    ]);
    assert.match(changes[0].field, /m_list\["scene"\].*m_gameStatsSaves\["-1031447560"\]\.m_value$/);
    assert.match(changes[2].label, /Localized Trial.*Win.*State/);
});

test("uses name fallbacks only when a persistent identifier is missing", () => {
    function snapshot(sceneGuid: string | undefined, questGuid: string | undefined, state: string) {
        return save(scene("Manager", sceneGuid, entity(undefined,
            quests(quest("Trial", questGuid, step(0, "Open", state))),
        )));
    }
    const matched = compareSaves(snapshot("new", undefined, "Started"), snapshot(undefined, "q", "Ended"));
    assert.deepEqual(matched.changes.map(change => [change.before, change.after]), [["Started", "Ended"]]);
    assert.match(matched.changes[0].field, /^m_list\["new"\].*m_Data\["q"\]/);

    const separate = compareSaves(snapshot("one", "q", "Started"), snapshot("two", "q", "Started"));
    assert.ok(separate.changes.some(change => change.before === "Started" && change.after === null));
    assert.ok(separate.changes.some(change => change.before === null && change.after === "Started"));
});

test("reports only whitelisted progress fields and supports added and removed records", () => {
    function snapshot(amount: number, efficiency: number, cleared: boolean, add: boolean) {
        return save(Object.assign(
            scene("Arena", "arena", entity(40, { m_dataList: [
                { m_data: [{
                    "@type": "Fixture.WaveSpawner",
                    m_IsWaveCleared: cleared, m_CurrentSpawnCount: Number(cleared),
                    m_LastTimeStamp: amount, m_position: [amount, 0, 0],
                }] },
                { m_isActive: !cleared, m_isComplete: cleared },
            ] }), entity(50, { m_dataList: [{
                m_progression: {
                    m_account: { m_id: amount }, m_screenshot: String(amount),
                    m_playerUpgradeProgressionData: { m_potionEffectUpgrades: efficiency, m_unknown: amount },
                    m_playerInventoryProgressionData: {
                        m_newItems: [String(amount)], m_inventory: [
                            item("Crystal", amount), item(add ? "New item" : "Old item", 1),
                        ],
                    },
                },
                m_inventoryStateInfoData: { m_items: [item("Potion", amount)] },
            }] })),
            { m_screenshot: String(amount) },
        ));
    }
    const { changes } = compareSaves(snapshot(10, 3, true, false), snapshot(11, 0, false, true));
    assert.equal(changes.length, 9);
    const byField = (field: string) => changes.filter(change => change.field.endsWith(field));
    assert.deepEqual(byField("m_potionEffectUpgrades").map(change => change.after), ["0"]);
    assert.deepEqual(byField("m_CurrentSpawnCount").map(change => change.after), ["0"]);
    assert.deepEqual(byField("m_isActive").map(change => change.after), ["true"]);
    assert.deepEqual(byField('m_inventory["Old item"].m_itemAmount').map(change => change.after), [null]);
    assert.deepEqual(byField('m_inventory["New item"].m_itemAmount').map(change => change.before), [null]);
    assert.ok(changes.some(change => change.category === "Inventory" && change.label.includes("Potion")));
    assert.equal(new Set(changes.map(change => change.key)).size, changes.length);
});

test("keeps a type-only change legible in the comparison and its JSON export", () => {
    const snapshot = (value: unknown) => save(scene("Manager", undefined, entity(1, stats(stat(42, value)))));
    for (const value of [4, true, 9007199254740993n]) {
        const [change] = compareSaves(snapshot(value), snapshot(String(value))).changes;
        assert.equal(change.before, String(value));
        assert.equal(change.after, JSON.stringify(String(value)));
        assert.match(change.field, /\.m_value$/);
        assert.equal(change.key, change.field);
    }
});

test("pairs duplicate element IDs across reordering and gives changed fields unique keys", () => {
    function snapshot(...steps: object[]) {
        return save(scene("Manager", undefined, entity(undefined, quests(quest("Trial", undefined, ...steps)))));
    }
    const first = step(1, "First", "Started", 1);
    const second = step(1, "Second", "Started", 2);
    const same = compareSaves(snapshot(first, second), snapshot(second, first));
    assert.deepEqual(same.changes, []);
    assert.match(same.warnings.join(" "), /pairings may be ambiguous/);
    const updatedFirst = step(1, "First", "Ended", 1);
    const updatedSecond = step(1, "Second", "Ended", 2);
    const updates = compareSaves(snapshot(first, second), snapshot(updatedSecond, updatedFirst)).changes;
    assert.equal(updates.length, 2);
    assert.equal(new Set(updates.map(change => change.key)).size, 2);
    assert.deepEqual(updates, compareSaves(snapshot(second, first), snapshot(updatedFirst, updatedSecond)).changes);
});

test("bounds comparison output and warns when the root layout cannot be compared", () => {
    const entries = Array.from({ length: 2_001 }, (_, index) => stat(index, index));
    const result = compareSaves(save(), save(scene("Manager", undefined, entity(undefined, stats(...entries)))));
    assert.equal(result.changes.length, 2_000);
    assert.deepEqual(result.warnings, ["Showing the first 2000 changes. 1 more were omitted."]);
    assert.equal(compareSaves({}, save()).warnings.length, 1);
});
