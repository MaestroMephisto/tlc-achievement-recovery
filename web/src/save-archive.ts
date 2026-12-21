import { BlobReader, BlobWriter, Uint8ArrayReader, ZipReader, ZipWriter } from "@zip.js/zip.js/index-native.js";
import type { Entry } from "@zip.js/zip.js/index-native.js";
import { check } from "./save-json";

type Bytes = Uint8Array<ArrayBuffer>;
interface Archive { entries: Entry[]; comment: Uint8Array }
export interface SlotArchive extends Archive {
    active: string;
    snapshots: Map<string, Entry[]>;
    slot: string;
}
interface SaveBytes { blob: Bytes; raw: Bytes; text: string }
export interface Snapshot extends SaveBytes { timestamp: string; entry: Entry }
const MiB = 1024 ** 2;
const archiveLimit = 128 * MiB;
const saveLimit = 64 * MiB;
const memberLimit = 128 * MiB;
const zipOptions = {
    useWebWorkers: false, useCompressionStream: true, strictness: "strict" as const,
    checkOverlappingEntry: true, checkCrc32: true,
};
const reservedName = /^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|(?:COM|LPT)[1-9¹²³])$/i;
const decoder = new TextDecoder("utf-8", { fatal: true });
const jsonDecoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const encoder = new TextEncoder();
// See docs/SAVE_INVESTIGATION.md#envelope. Two little-endian uint64 sizes
// end the outer header. The inflated prefix ends with the uint32 JSON byte count.
const header = 1074;
const lengths = 1058;
const jsonStart = 21;
const jsonLength = 17;

function checkSupport() {
    try {
        new CompressionStream("deflate-raw");
        new DecompressionStream("deflate-raw");
    } catch {
        throw new Error("Open this page in a current browser with ZIP compression streams.");
    }
}

function view(bytes: Uint8Array) {
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function equalBytes(a: Uint8Array, b: Uint8Array) {
    return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

function boundedBytes(limit: number, message: string) {
    let size = 0;
    const chunks: Uint8Array[] = [];
    return {
        writable: new WritableStream<Uint8Array>({
            write(chunk) {
                size += chunk.length;
                check(size <= limit, message);
                chunks.push(chunk);
            },
        }),
        collect() {
            const bytes = new Uint8Array(size);
            let offset = 0;
            for (const chunk of chunks) {
                bytes.set(chunk, offset);
                offset += chunk.length;
            }
            return bytes;
        },
    };
}

function pathValidator() {
    const explicit = new Set<string>();
    const directories = new Map<string, string>();
    const files = new Set<string>();
    return (entry: Entry) => {
        const name = entry.filename;
        check(entry.directory === name.endsWith("/"), "Invalid ZIP directory entry");
        const path = (entry.directory ? name.slice(0, -1) : name).split("/");
        check(name.length <= 1024 && path.length <= 32, "ZIP member path too long or deep");
        check(path.every(part => part && !/[. ]$/.test(part)
            // oxlint-disable-next-line no-control-regex -- Windows forbids control characters in paths.
            && !/[\\:*?"<>|\u0000-\u001f]/.test(part)
            && !reservedName.test(part.split(".")[0].trimEnd())), "Unsafe archive path");
        const kind = (entry.externalFileAttributes >>> 16) & 0o170000;
        check((kind === 0 || kind === (entry.directory ? 0o040000 : 0o100000))
            && !(entry.externalFileAttributes & 0x400), "Unsupported ZIP member type");
        const folded = path.map(part => part.toLowerCase().replaceAll("ß", "ss")
            .replaceAll("ς", "σ").normalize("NFC"));
        const key = folded.join("/");
        check(!explicit.has(key), "Duplicate or case-conflicting archive paths");
        explicit.add(key);
        for (let depth = 1; depth <= path.length - Number(!entry.directory); depth++) {
            const parent = folded.slice(0, depth).join("/");
            const spelling = path.slice(0, depth).join("/");
            check(!files.has(parent) && (!directories.has(parent) || directories.get(parent) === spelling),
                "Conflicting archive directory paths");
            directories.set(parent, spelling);
        }
        if (!entry.directory) {
            check(!directories.has(key), "Archive file conflicts with a directory");
            files.add(key);
        }
    };
}

async function readZip(file: Blob): Promise<Archive> {
    checkSupport();
    check(file.size <= archiveLimit, "Input ZIP too large");
    const reader = new ZipReader(new BlobReader(file), zipOptions);
    const entries: Entry[] = [];
    const checkPath = pathValidator();
    let total = 0;
    try {
        for await (const entry of reader.getEntriesGenerator()) {
            check(entries.length < 4096, "Too many ZIP members");
            checkPath(entry);
            check(!entry.encrypted && [0, 8].includes(entry.compressionMethod),
                "Unsupported ZIP compression or encryption");
            check(Number.isSafeInteger(entry.uncompressedSize) && entry.uncompressedSize >= 0
                && entry.uncompressedSize <= memberLimit, "ZIP member too large");
            check(!entry.directory || entry.uncompressedSize === 0, "Invalid ZIP directory entry");
            total += entry.uncompressedSize;
            check(total <= 256 * MiB, "Expanded ZIP too large");
            entries.push(entry);
        }
        return { entries, comment: reader.comment ?? new Uint8Array() };
    } finally {
        await reader.close();
    }
}

async function readMember(entry: Entry): Promise<Bytes> {
    if (entry.directory) return new Uint8Array();
    const sink = boundedBytes(entry.uncompressedSize, "ZIP member exceeds its declared size");
    await entry.getData(sink.writable, zipOptions);
    const bytes = sink.collect();
    check(bytes.length === entry.uncompressedSize, "ZIP member size does not match");
    return bytes;
}

export async function openSlot(file: Blob): Promise<SlotArchive> {
    const archive = await readZip(file);
    const pointers = archive.entries.filter(entry => /^(?:[^/]+\/)*SaveSlot[123]\/lastSavedFolder\.txt$/
        .test(entry.filename));
    check(pointers.length === 1, "Expected exactly one SaveSlot pointer");
    const pointer = pointers[0];
    check(pointer.uncompressedSize <= 4096, "SaveSlot pointer too large");
    const active = decoder.decode(await readMember(pointer)).trim();
    check(/^[0-9]+$/.test(active), "Invalid save timestamp");
    const slot = pointer.filename.slice(0, pointer.filename.lastIndexOf("/"));
    const snapshots = new Map<string, Entry[]>();
    for (const entry of archive.entries) {
        if (!entry.filename.startsWith(slot + "/")) continue;
        const match = /^Save_([0-9]+)\/PopSaveGameSlot\d+Index0\.AlkSave$/
            .exec(entry.filename.slice(slot.length + 1));
        if (!match) continue;
        const timestamp = match[1];
        if (!snapshots.has(timestamp)) snapshots.set(timestamp, []);
        snapshots.get(timestamp)!.push(entry);
    }
    check(snapshots.get(active)?.length === 1, "Expected exactly one active .AlkSave");
    return { ...archive, active, snapshots, slot: slot.slice(slot.lastIndexOf("/") + 1) };
}

async function ungzip(bytes: Bytes, limit: number): Promise<Bytes> {
    const output = boundedBytes(limit, "Gzip expands beyond the AlkSave header size");
    await new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).pipeTo(output.writable);
    return output.collect();
}

export async function unpackSave(blob: Bytes): Promise<SaveBytes> {
    check(blob.length > header + 10 && blob[header] === 31 && blob[header + 1] === 139
        && blob[header + 2] === 8 && blob[header + 3] === 0,
    "Unknown AlkSave layout or unsupported gzip flags");
    const size = view(blob).getBigUint64(lengths, true);
    const compressed = view(blob).getBigUint64(lengths + 8, true);
    check(size >= BigInt(jsonStart) && size <= BigInt(saveLimit)
        && compressed === BigInt(blob.length - header), "Invalid AlkSave header sizes");
    const raw = await ungzip(blob.subarray(header), Number(size));
    check(raw.length === Number(size), "Gzip stream does not match the AlkSave header");
    check(view(raw).getUint32(jsonLength, true) === raw.length - jsonStart, "JSON length does not match");
    return { blob, raw, text: jsonDecoder.decode(raw.subarray(jsonStart)) };
}

export async function openSnapshot(slot: SlotArchive, timestamp = slot.active): Promise<Snapshot> {
    const selected = slot.snapshots.get(timestamp);
    check(selected?.length === 1, "Missing or ambiguous snapshot .AlkSave");
    const entry = selected[0];
    return { ...(await unpackSave(await readMember(entry))), timestamp, entry };
}

export async function packSave(snapshot: Snapshot, text: string): Promise<Bytes> {
    const data = encoder.encode(text);
    const rawLength = jsonStart + data.length;
    check(rawLength <= saveLimit, "Repaired save too large");
    const raw = new Uint8Array(rawLength);
    raw.set(snapshot.raw.subarray(0, jsonLength));
    view(raw).setUint32(jsonLength, data.length, true);
    raw.set(data, jsonStart);
    const compressed = await new Response(
        new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip")),
    ).arrayBuffer();
    const gzip = new Uint8Array(compressed);
    check(gzip.length >= 18 && gzip[3] === 0, "Unsupported output gzip flags");
    const patched = new Uint8Array(header + gzip.length);
    patched.set(snapshot.blob.subarray(0, header));
    patched.set(gzip, header);
    patched.set(snapshot.blob.subarray(header, header + 10), header);
    view(patched).setBigUint64(lengths, BigInt(raw.length), true);
    view(patched).setBigUint64(lengths + 8, BigInt(gzip.length), true);
    check(equalBytes((await unpackSave(patched)).raw, raw), "Gzip verification failed");
    return patched;
}

export async function buildZip(slot: SlotArchive, snapshot: Snapshot, patched: Bytes): Promise<Blob> {
    check(snapshot.timestamp === slot.active, "Repair requires the active snapshot");
    check(!equalBytes(snapshot.blob, patched), "Active save did not change");
    const writer = new ZipWriter(new BlobWriter("application/zip"), zipOptions);
    for (const entry of slot.entries) {
        const contents = entry === snapshot.entry ? patched : await readMember(entry);
        await writer.add(entry.filename, entry.directory ? undefined : new Uint8ArrayReader(contents), {
            directory: entry.directory,
            level: entry.compressionMethod === 0 ? 0 : 6,
            lastModDate: entry.lastModDate,
            comment: entry.comment,
            externalFileAttributes: entry.externalFileAttributes,
            internalFileAttributes: entry.internalFileAttributes,
            versionMadeBy: entry.versionMadeBy,
        });
    }
    const result = await writer.close(slot.comment);
    check(result.size <= archiveLimit, "Output ZIP too large");
    const verified = await readZip(result);
    check(verified.entries.length === slot.entries.length && equalBytes(slot.comment, verified.comment),
        "ZIP member list or comment changed");
    for (const [index, original] of slot.entries.entries()) {
        const rebuilt = verified.entries[index];
        check(rebuilt.filename === original.filename, "ZIP member list changed");
        check((rebuilt.comment ?? "") === (original.comment ?? ""), "ZIP member comment changed");
        const expected = original === snapshot.entry ? patched : await readMember(original);
        check(equalBytes(await readMember(rebuilt), expected), "ZIP member verification failed");
    }
    return result;
}
