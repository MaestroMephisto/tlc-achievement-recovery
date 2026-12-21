import assert from "node:assert/strict";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { BlobWriter, Uint8ArrayReader, ZipReader, ZipWriter } from "@zip.js/zip.js/index-native.js";
import type { FixId } from "../src/protocol";
import { diagnostic, RecoveryModel } from "../src/recovery";
import { buildZip, openSlot, openSnapshot, unpackSave } from "../src/save-archive";
import { executeJob } from "../src/worker-api";

const active = "134000000000000003";
const older = "134000000000000001";
const oldest = "999";

function framedSave(counter: number, quests: unknown[] = [], stats: unknown[] = []) {
    const data = {
        m_list: [{
            m_sceneName: "GameManager",
            m_entities: [{ m_frames: [{
                "@type": "Fixture.QuestSaveDataFrame",
                m_Data: [...quests, {
                    m_elementName: "!AirDancer_KillNMEInTheAir",
                    m_questElementsFlatList: Array.from({ length: 6 }, (_, id) => ({
                        m_saveID: id, m_currentState: "Ended", m_waitForCondition: false,
                        m_logInfoState: "Ended", m_currentCount: 0,
                    })),
                }],
            }, {
                "@type": "Fixture.GameStatsDataFrame",
                m_gameStatsSaves: [...stats, { m_hashCodeStatData: 871282877, m_value: counter }],
            }] }],
        }, {
            m_sceneName: "EntitiesManager",
            m_entities: [{ m_frames: [{ m_dataList: [{ m_progression: {} }] }] }],
        }],
    };
    const json = Buffer.from(JSON.stringify(data));
    const prefix = Buffer.alloc(21);
    prefix.writeUInt32LE(json.length, 17);
    const raw = Buffer.concat([prefix, json]);
    const compressed = gzipSync(raw);
    const header = Buffer.alloc(1074);
    header.writeBigUInt64LE(BigInt(raw.length), 1058);
    header.writeBigUInt64LE(BigInt(compressed.length), 1066);
    return new Uint8Array(Buffer.concat([header, compressed]));
}

async function slotFile({
    activeBytes = framedSave(37),
    olderBytes = framedSave(31),
    activeComment = "entrée € " + active,
} = {}) {
    const writer = new ZipWriter(new BlobWriter(), { useWebWorkers: false, level: 0 });
    const pointer = new TextEncoder().encode("\uFEFF " + active + "\r\n");
    await writer.add("SaveSlot1/lastSavedFolder.txt", new Uint8ArrayReader(pointer));
    for (const [timestamp, bytes, comment] of [
        [active, activeBytes, activeComment],
        [older, olderBytes, "entrée € " + older],
        [oldest, framedSave(25), ""],
    ] as const) {
        await writer.add("SaveSlot1/Save_" + timestamp + "/PopSaveGameSlot1Index0.AlkSave",
            new Uint8ArrayReader(bytes), { comment });
    }
    return new File([await writer.close()], "Synthetic.ZIP");
}

test("validates the framed save and keeps the full active pointer across snapshots", async () => {
    const slot = await openSlot(await slotFile());
    assert.equal(slot.active, active);
    assert.match((await openSnapshot(slot)).text, /"m_value":37/);
    assert.match((await openSnapshot(slot, older)).text, /"m_value":31/);
    await assert.rejects(() => openSnapshot(slot, "100"), /Missing or ambiguous snapshot/);

    const badGzip = framedSave(37);
    badGzip[badGzip.length - 8] ^= 0x80;
    await assert.rejects(() => unpackSave(badGzip));

    const badLength = framedSave(37);
    new DataView(badLength.buffer).setBigUint64(1058, 2n ** 32n, true);
    await assert.rejects(() => unpackSave(badLength), /Invalid AlkSave header sizes/);
});

test("repeated diagnostics leave the shared model and its source records untouched", async () => {
    const { text } = await unpackSave(framedSave(37));
    const model = new RecoveryModel(text);
    const before = diagnostic(model);
    assert.deepEqual(diagnostic(text), before);
    for (const { id, eligible, reason } of before.slice().reverse()) {
        if (id === "warrior-within") continue;
        if (eligible) {
            model.checkRepair(id);
            new RecoveryModel(text).repair(id);
        } else {
            assert.throws(() => model.checkRepair(id), { message: reason });
            assert.throws(() => new RecoveryModel(text).repair(id), { message: reason });
        }
    }
    assert.deepEqual(diagnostic(model), before);
    assert.deepEqual(model.document.changes, []);
    assert.equal(model.document.verifiedOutput(), text);
    model.repair("air-dancer");
    assert.match(model.document.verifiedOutput(), /"m_value":29/);
});

test("diagnostics reject an otherwise valid target repeated outside the statistics frame", async () => {
    const { text } = await unpackSave(framedSave(37));
    const data = JSON.parse(text);
    data.unrelated = data.m_list[0].m_entities[0].m_frames[1].m_gameStatsSaves[0];
    const model = new RecoveryModel(JSON.stringify(data));
    const result = diagnostic(model).find(item => item.id === "air-dancer");
    assert.equal(result?.eligible, false);
    assert.match(result?.reason ?? "", /unique target record/);
    assert.deepEqual(model.document.changes, []);
});

test("worker checks both confirmations and keeps advanced recovery isolated", async () => {
    const file = await slotFile();
    const input = { file, fixes: ["air-dancer"] as FixId[], confirmed: false, advancedConfirmed: false };
    await assert.rejects(() => executeJob({ id: 1, kind: "preview", input }), /already earned/);
    await assert.rejects(() => executeJob({
        id: 2, kind: "repair", input: { ...input, confirmed: true, fixes: ["honorable-end"] },
    }), /separate confirmation/);
    await assert.rejects(() => executeJob({
        id: 3, kind: "preview",
        input: { ...input, confirmed: true, advancedConfirmed: true, fixes: ["honorable-end", "air-dancer"] },
    }), /isolated test/);
});

test("worker analysis adds read-only observations for the chosen snapshot", async () => {
    const file = await slotFile();
    const analysis = await executeJob({ id: 1, kind: "analyze", input: { file, snapshot: older } });
    assert.ok("observations" in analysis);
    assert.equal(analysis.snapshot, older);
    assert.deepEqual(analysis.trials, []);
    assert.deepEqual(analysis.observations.find(item => item.objectiveId === "time-served"),
        { objectiveId: "time-served", status: "unknown", reason: "missing-quest" });
    assert.equal(analysis.objectives.find(item => item.id === "air-dancer")?.eligible, true);
});

test("the worker rebuilds two distinct Jailer trials from the same original, preserving the recorded kill", async () => {
    const quest = {
        m_GUID: "6fd719fd24ad6de47bc239da093262fe", m_elementName: "!Jailer Death Manager", m_isSilent: true,
        m_questElementsFlatList: ["root", "Jailer Death", "Achievement", "", "ContentSequenceOf_Jailer"].map(
            (name, id) => ({ m_saveID: id, m_elementName: name, m_currentState: "Ended", m_waitForCondition: false,
                m_logInfoState: "Ended", m_currentCount: 0 })),
    };
    const file = await slotFile({ activeBytes: framedSave(37, [quest]) });
    const before = await file.arrayBuffer();
    const analyze = await executeJob({ id: 1, kind: "analyze", input: { file } });
    assert.ok("trials" in analyze);
    const trial = { objectiveId: "time-served", method: "replay" } as const;
    const sequence = { ...trial, method: "sequence" } as const;
    assert.deepEqual(analyze.trials, [trial, sequence]);
    const base = { file, fixes: [], confirmed: true, advancedConfirmed: false, trialConfirmed: true, trial };
    for (const kind of ["preview", "repair"] as const) {
        for (const invalid of [
            { ...base, confirmed: false }, { ...base, trialConfirmed: false },
            { ...base, fixes: ["air-dancer" as const] }, { ...base, file: await slotFile() },
            { ...base, trial: { ...trial, objectiveId: "total-recall" } },
            { ...base, trial: { ...trial, method: "counter" as const } },
        ]) await assert.rejects(() => executeJob({ id: 2, kind, input: invalid }));
    }
    for (const choice of [trial, sequence]) {
        const input = { ...base, trial: choice };
        const preview = await executeJob({ id: 3, kind: "preview", input });
        const output = await executeJob({ id: 4, kind: "repair", input });
        assert.ok("changes" in preview && "archive" in output);
        assert.deepEqual(output.changes, preview.changes);
        assert.equal(output.filename, "Synthetic_time-served_" + choice.method + "_TEST.zip");
        const slot = await openSlot(output.archive);
        const changed = JSON.parse((await openSnapshot(slot)).text).m_list[0].m_entities[0].m_frames[0].m_Data[0];
        const steps = changed.m_questElementsFlatList;
        assert.deepEqual(steps[1], quest.m_questElementsFlatList[1]);
        assert.equal(steps[2].m_currentState, "DataNotLoaded");
        assert.equal(steps[3].m_currentState, choice.method === "replay" ? "Ended" : "Unavailable");
        assert.equal(steps[0].m_currentState, "Started");
        assert.equal(steps[4].m_currentState, "Started");
        assert.equal((await openSnapshot(slot, older)).text, (await openSnapshot(await openSlot(file), older)).text);
    }
    assert.deepEqual(await file.arrayBuffer(), before);
});

test("worker sorts snapshots, previews changes and names a separate verified ZIP", async () => {
    const file = await slotFile();
    const before = new Uint8Array(await file.arrayBuffer());
    const listed = await executeJob({ id: 1, kind: "list", input: { file } });
    assert.ok("snapshots" in listed);
    // Plain lexical sorting puts "999" last.
    assert.deepEqual(listed.snapshots, [oldest, older, active]);

    const input = { file, fixes: ["air-dancer"] as FixId[], confirmed: true, advancedConfirmed: false };
    const preview = await executeJob({ id: 2, kind: "preview", input });
    assert.ok("actions" in preview && !("archive" in preview));
    assert.ok(preview.changes.includes("stat 871282877 -> 29"));

    const repair = await executeJob({ id: 3, kind: "repair", input });
    assert.ok("archive" in repair);
    assert.equal(repair.filename, "Synthetic_TEST.zip");
    const output = await openSlot(repair.archive);
    assert.equal(output.active, active);
    assert.match((await openSnapshot(output)).text, /"m_value":29/);
    assert.match((await openSnapshot(output, older)).text, /"m_value":31/);
    assert.equal(output.snapshots.get(active)?.[0].comment, "entrée € " + active);
    assert.deepEqual(new Uint8Array(await file.arrayBuffer()), before);
});

function candidate(guid: string, names: string[], title = "Synthetic") {
    return {
        m_GUID: guid, m_elementName: title, m_isSilent: false,
        m_questElementsFlatList: [title, ...names, "ContentSequenceOf_" + title].map((name, id) => ({
            m_saveID: id, m_elementName: name, m_currentState: "Ended", m_waitForCondition: false,
            m_logInfoState: "Ended", m_currentCount: 0,
        })).reverse(),
    };
}

test("the joint and quest-only spike trials reset the condition and differ only on the unique candidate statistic", async () => {
    const trap = candidate("919117a1495873a4c821797d8e1d7259", [
        "Condiition_DeadlyTrap_KillNMYInSpikes", "Stat_DeadlyTrap_KillNMYInSpikes", "", "Stat_DeadlyTrap_KillNMYInSpikes",
    ]);
    const stat = { m_hashCodeStatData: -108326301, m_value: 6 };
    const make = (stats: unknown[]) => slotFile({ activeBytes: framedSave(37, [trap], stats) });
    const file = await make([stat]);
    for (const method of ["counter", "condition"] as const) {
        const trial = { objectiveId: "deadly-trap", method };
        const input = { file, fixes: [], trial, confirmed: true, trialConfirmed: true, advancedConfirmed: false };
        const result = await executeJob({ id: 7, kind: "repair", input });
        assert.ok("archive" in result);
        const frames = JSON.parse((await openSnapshot(await openSlot(result.archive))).text).m_list[0].m_entities[0].m_frames;
        const steps = frames[0].m_Data[0].m_questElementsFlatList;
        assert.equal(steps[4].m_currentCount, 4);
        assert.equal(steps[4].m_waitForCondition, true);
        assert.equal(steps[1].m_currentState, "Unavailable");
        assert.deepEqual(frames[1].m_gameStatsSaves.map((s: { m_value: number }) => s.m_value),
            [method === "counter" ? 4 : 6, 37]);
        if (method === "counter") {
            for (const stats of [[], [stat, stat], [{ ...stat, m_value: 3 }]]) {
                const other = await make(stats);
                await assert.rejects(() => executeJob({ id: 8, kind: "repair", input: { ...input, file: other } }));
            }
        }
    }
});

test("only exact, unique base game targets produce trials, even with localized quest names", async () => {
    const amulets = candidate("066318b542ee14347ba2d3ca927eb83f",
        ["Condition_Scholar_CollectAllStoneOfKnowledge", "Stat_Scholar_CollectAllStoneOfKnowledge", ""]);
    const dlc = candidate("0ef9c92f7ee2a6a498982ea00e1b3979", ["", "Achievement_DLC_MindBling_FindEveryAmulets", "", "", "", ""]);
    const general = candidate("76cc870c18c33c74e861dc0cb0de6131", Array(31).fill(""), "Autre langue");
    general.m_questElementsFlatList[32 - 15].m_elementName = "CHECK ARDASHIR DEATH";
    general.m_questElementsFlatList[32 - 8].m_elementName = "Achievement";
    general.m_questElementsFlatList[32 - 30].m_currentState = "Unavailable";
    const list = async (...quests: unknown[]) => {
        const file = await slotFile({ activeBytes: framedSave(37, quests) });
        const result = await executeJob({ id: 9, kind: "analyze", input: { file } });
        assert.ok("trials" in result);
        return result.trials.map(t => [t.objectiveId, t.method]);
    };
    assert.deepEqual(await list(amulets, dlc, general), [
        ["tools-of-a-prophet", "replay"], ["tools-of-a-prophet", "recheck"],
        ["a-warriors-end", "replay"], ["a-warriors-end", "sequence"],
    ]);
    assert.deepEqual(await list(amulets, amulets, dlc), []);
    assert.deepEqual(await list({ ...dlc, m_GUID: amulets.m_GUID }), []);
    const steps = amulets.m_questElementsFlatList;
    steps.push(steps[0]);
    assert.deepEqual(await list(amulets), []);
    steps.pop();
    steps[2].m_elementName = "Achievement_DLC_MindBling_FindEveryAmulets";
    assert.deepEqual(await list(amulets), []);
    general.m_questElementsFlatList[32 - 15].m_currentState = "Unavailable";
    assert.deepEqual(await list(general), []);
});

test("buildZip rejects the rebuilt ZIP when only a member comment has changed", async (t) => {
    const slot = await openSlot(await slotFile());
    const snapshot = await openSnapshot(slot);
    const patched = framedSave(29);
    const rebuilt = await slotFile({ activeBytes: patched, activeComment: "Changed comment" });
    t.mock.method(ZipWriter.prototype, "close", async () => rebuilt);

    await assert.rejects(() => buildZip(slot, snapshot, patched), /^Error: ZIP member comment changed$/);
});

test("buildZip rejects valid CRCs for an unexpected change to an untouched member", async (t) => {
    const slot = await openSlot(await slotFile());
    const snapshot = await openSnapshot(slot);
    const patched = framedSave(29);
    const rebuilt = await slotFile({ activeBytes: patched, olderBytes: framedSave(32) });
    t.mock.method(ZipWriter.prototype, "close", async () => rebuilt);

    await assert.rejects(() => buildZip(slot, snapshot, patched), /^Error: ZIP member verification failed$/);
});

test("buildZip rejects reserved paths during output verification", async (t) => {
    const slot = await openSlot(await slotFile());
    const snapshot = await openSnapshot(slot);
    const patched = framedSave(29);
    const archive = await slotFile({ activeBytes: patched });
    // Use a same-length ASCII replacement in both headers of the generated ZIP.
    const bytes = Buffer.from(await archive.arrayBuffer()).toString("latin1");
    const invalid = new Blob([Buffer.from(bytes.replaceAll("SaveSlot1/", "CON.slot9/"), "latin1")]);
    assert.equal(invalid.size, archive.size);
    t.mock.method(ZipWriter.prototype, "close", async () => invalid);

    await assert.rejects(() => buildZip(slot, snapshot, patched), /^Error: Unsafe archive path$/);
});

test("buildZip rejects an oversized output before reopening it", async (t) => {
    const slot = await openSlot(await slotFile());
    const snapshot = await openSnapshot(slot);
    const oversized = new Blob();
    Object.defineProperty(oversized, "size", { value: 128 * 1024 ** 2 + 1 });
    t.mock.method(ZipWriter.prototype, "close", async () => oversized);

    await assert.rejects(() => buildZip(slot, snapshot, framedSave(29)), /^Error: Output ZIP too large$/);
});

test("buildZip enforces member and aggregate expanded size limits during output verification", async (t) => {
    const generateEntries = ZipReader.prototype.getEntriesGenerator;
    for (const { bytes, message } of [
        { bytes: 128 * 1024 ** 2 + 1, message: "ZIP member too large" },
        { bytes: 128 * 1024 ** 2, message: "Expanded ZIP too large" },
    ]) {
        await t.test(message, async (subtest) => {
            const slot = await openSlot(await slotFile());
            const snapshot = await openSnapshot(slot);
            subtest.mock.method(ZipReader.prototype, "getEntriesGenerator", async function* (this: ZipReader<Blob>) {
                for await (const entry of generateEntries.call(this)) {
                    yield { ...entry, uncompressedSize: bytes };
                }
            });
            await assert.rejects(() => buildZip(slot, snapshot, framedSave(29)), { message });
        });
    }
});
