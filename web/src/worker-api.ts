import { REPAIRS } from "./catalog";
import { compareSaves } from "./compare";
import { observeSave } from "./observations";
import type { Results, WorkerRequest } from "./protocol";
import { applyRepairs, diagnostic, RecoveryModel } from "./recovery";
import { buildZip, openSlot, openSnapshot, packSave } from "./save-archive";
import { check, SaveDocument } from "./save-json";
import { applyTrial, availableTrials } from "./trials";

export async function executeJob(request: WorkerRequest): Promise<Results[keyof Results]> {
    if (request.kind === "compare") {
        const { left, right } = request.input;
        const leftSlot = await openSlot(left.file);
        const rightSlot = right.file === left.file ? leftSlot : await openSlot(right.file);
        const before = await openSnapshot(leftSlot, left.snapshot);
        const after = await openSnapshot(rightSlot, right.snapshot);
        return compareSaves(new SaveDocument(before.text).data, new SaveDocument(after.text).data);
    }

    const slot = await openSlot(request.input.file);
    if (request.kind === "list") {
        const snapshots = [...slot.snapshots.keys()].sort((a, b) => a.length - b.length || a.localeCompare(b));
        return { slot: slot.slot, active: slot.active, snapshots };
    }
    if (request.kind === "analyze") {
        const snapshot = await openSnapshot(slot, request.input.snapshot);
        const model = new RecoveryModel(snapshot.text);
        return {
            slot: slot.slot, active: slot.active, snapshot: snapshot.timestamp,
            objectives: diagnostic(model),
            observations: observeSave(model.document),
            trials: snapshot.timestamp === slot.active ? availableTrials(model) : [],
        };
    }

    const { file, fixes, confirmed, advancedConfirmed, trial, trialConfirmed } = request.input;
    check(confirmed === true, "Confirm that you have already earned the selected objectives.");
    if (trial) {
        check(trialConfirmed === true && fixes.length === 0, "Experimental trials require confirmation and an isolated test.");
    }
    if (fixes.includes("honorable-end")) {
        check(fixes.length === 1 && advancedConfirmed,
            "An Honorable End requires separate confirmation and an isolated test.");
    }
    const snapshot = await openSnapshot(slot);
    const { text, changes } = trial ? applyTrial(snapshot.text, trial) : applyRepairs(snapshot.text, fixes);
    const actions = trial ? [trial.objectiveId + " / " + trial.method]
        : REPAIRS.filter(option => fixes.includes(option.id)).map(option => option.action);
    if (request.kind === "preview") return { changes, actions };

    const archive = await buildZip(slot, snapshot, await packSave(snapshot, text));
    const suffix = trial ? "_" + trial.objectiveId + "_" + trial.method : "";
    const filename = file.name.replace(/\.zip$/i, "") + suffix + "_TEST.zip";
    return { archive, filename, changes, actions };
}
