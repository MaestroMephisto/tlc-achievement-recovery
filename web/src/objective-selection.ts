import { REPAIRS } from "./catalog";
import { CATALOG } from "./objectives";
import type { Observation } from "./observations";
import type { Analysis, FixId, Objective } from "./protocol";

export type AwardStatus = "unknown" | "locked" | "unlocked";
export type SaveProgress = "complete" | "incomplete" | "unknown";

export function saveProgress(objective?: Objective, observation?: Observation): SaveProgress {
    if (objective?.eligible === true) return "complete";

    const progress = objective?.progress;
    switch (progress?.kind) {
        case "counter":
            if (progress.quest === "Started" || progress.condition === "Started") return "incomplete";
            // Completed-looking quest steps and a low statistic can reflect different saved states.
            if (progress.quest === "Ended" && progress.condition === "Ended"
                && progress.stat && /^\d+$/.test(progress.stat)
                && BigInt(progress.stat) >= BigInt(progress.target)) return "complete";
            return "unknown";
        case "potion":
            if (progress.efficiency === "3") return "complete";
            return ["0", "1", "2"].some(value => value === progress.efficiency) ? "incomplete" : "unknown";
        case "quest":
            if (progress.state === "Ended") return "complete";
            return progress.state === "Started" ? "incomplete" : "unknown";
        case "athra":
            if (progress.pending.length > 0) return "incomplete";
            if (observation?.status === "observed" && observation.steps.length === 10
                && observation.steps.every(step => step.state === "Ended")) return "complete";
            return "unknown";
        default: return "unknown";
    }
}

export function eligibleFix(id: string, award: AwardStatus, analysis: Analysis | null): FixId | undefined {
    if (!analysis || analysis.snapshot !== analysis.active || award !== "locked") return;
    if (!analysis.objectives.some(objective => objective.id === id && objective.eligible === true)) return;
    const entry = CATALOG.objectives.find(objective => objective.id === id);
    if (entry?.coverage !== "supported" || entry.repairId !== id) return;
    return REPAIRS.find(repair => repair.id === id)?.id;
}

export function compatibleSelection(fixes: readonly FixId[], next: FixId): boolean {
    return fixes.includes(next) || (next === "honorable-end" ? fixes.length === 0 : !fixes.includes("honorable-end"));
}
