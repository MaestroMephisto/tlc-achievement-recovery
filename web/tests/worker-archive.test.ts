import assert from "node:assert/strict";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { BlobWriter, Uint8ArrayReader, ZipReader, ZipWriter } from "@zip.js/zip.js/index-native.js";
import type { FixId } from "../src/protocol";
import { buildZip, openSlot, openSnapshot, unpackSave } from "../src/save-archive";
import { executeJob } from "../src/worker-api";

const active = "134000000000000003";
const older = "134000000000000001";
const oldest = "999";

function framedSave(counter: number) {
    const data = {
        m_list: [{
            m_sceneName: "GameManager",
            m_entities: [{ m_frames: [{
                "@type": "Fixture.QuestSaveDataFrame",
                m_Data: [{
                    m_elementName: "!AirDancer_KillNMEInTheAir",
                    m_questElementsFlatList: Array.from({ length: 6 }, (_, id) => ({
                        m_saveID: id, m_currentState: "Ended", m_waitForCondition: false,
                        m_logInfoState: "Ended", m_currentCount: 0,
                    })),
                }],
            }, {
                "@type": "Fixture.GameStatsDataFrame",
                m_gameStatsSaves: [{ m_hashCodeStatData: 871282877, m_value: counter }],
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
