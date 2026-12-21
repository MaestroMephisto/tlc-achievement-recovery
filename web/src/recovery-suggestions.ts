import type { Observation, ObservedStep } from "./observations";

type Suggestion =
    | { method: "play" | "replay" | "boss"; targets: ObservedStep[] }
    | { method: "counter"; targets: ObservedStep[]; stat: number; value: string; restartAt: number };

const OUTSTANDING = new Set(["Started", "NotStarted", "Unavailable"]);
export const BOSSES = new Set([
    "fists-and-arrows", "king-of-kings", "snake-in-the-sand", "the-forest-trespasser",
    "the-storm-master", "the-white-lion", "time-served", "the-end-of-time", "a-warriors-end",
]);

export function candidateProgress(observation: Observation | undefined) {
    if (observation?.status !== "observed") return;
    const { steps, rootState } = observation;
    const prerequisites = steps.filter(step => step.role === "condition" || step.role === "conversation");
    if (!prerequisites.length) return;
    const outstanding = prerequisites.filter(step => step.state !== "Ended");
    if (rootState === "Ended" && !outstanding.length) return { state: "complete", prerequisites } as const;
    if (rootState && OUTSTANDING.has(rootState) && outstanding.length
        && outstanding.every(step => OUTSTANDING.has(step.state))) {
        return { state: "incomplete", outstanding } as const;
    }
}

export function suggestRecovery(observation: Observation | undefined): Suggestion | undefined {
    if (observation?.status !== "observed") return;
    const progress = candidateProgress(observation);
    if (!progress) return;
    if (progress.state === "incomplete") return { method: "play", targets: progress.outstanding };

    const { objectiveId, steps, statistic } = observation;
    const { prerequisites } = progress;
    const actions = steps.filter(step => step.role === "action");
    if (!actions.length || actions.some(step => step.state !== "Ended")) return;
    if (BOSSES.has(objectiveId)) {
        // The exact quest GUID alone does not establish that these are the death and award steps.
        if (prerequisites.length === 1 && /\bdeath\b/i.test(prerequisites[0].name ?? "")
            && actions.length === 1 && actions[0].name === "Achievement") {
            return { method: "boss", targets: actions };
        }
        return;
    }

    if (objectiveId === "deadly-trap" || objectiveId === "natural-resources") {
        // Both candidate statistics could have coincidental counts. A result is a proposal only.
        if (statistic && BigInt(statistic.value) >= 5n) {
            return { method: "counter", targets: steps, stat: statistic.id, value: statistic.value, restartAt: 4 };
        }
        return;
    }

    return { method: "replay", targets: actions };
}
