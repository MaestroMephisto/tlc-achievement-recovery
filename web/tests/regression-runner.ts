import { readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { compareSaves } from "../src/compare";
import type { FixId } from "../src/protocol";
import { applyRepairs, errorMessage } from "../src/recovery";
import { buildZip, openSlot, openSnapshot, packSave } from "../src/save-archive";
import { SaveDocument } from "../src/save-json";

type Job =
    | { kind: "decode"; source: string }
    | { kind: "compare"; source: string; other?: string; before?: string; after?: string }
    | { kind: "repair"; source: string; fixes: FixId[]; output: string };

async function file(path: string) {
    return new File([await readFile(path)], basename(path), { type: "application/zip" });
}

async function execute(job: Job) {
    const slot = await openSlot(await file(job.source));
    if (job.kind === "decode") {
        for (const timestamp of slot.snapshots.keys()) {
            const snapshot = await openSnapshot(slot, timestamp);
            new SaveDocument(snapshot.text);
        }
        return { active: slot.active, snapshots: [...slot.snapshots.keys()] };
    }

    if (job.kind === "compare") {
        const other = job.other ? await openSlot(await file(job.other)) : slot;
        const [before, after] = await Promise.all([openSnapshot(slot, job.before), openSnapshot(other, job.after)]);
        return compareSaves(new SaveDocument(before.text).data, new SaveDocument(after.text).data);
    }

    const snapshot = await openSnapshot(slot);
    const repair = applyRepairs(snapshot.text, job.fixes);
    const patched = await packSave(snapshot, repair.text);
    const archive = await buildZip(slot, snapshot, patched);
    await writeFile(job.output, new Uint8Array(await archive.arrayBuffer()), { flag: "wx" });
    return { changes: repair.changes };
}

const jobs = JSON.parse(await readFile(process.argv[2], "utf8")) as Job[];
const answers = [];
for (const job of jobs) {
    try {
        answers.push({ ok: true, ...(await execute(job)) });
    } catch (error) {
        answers.push({ ok: false, error: errorMessage(error) });
    }
}
console.log(JSON.stringify(answers));
