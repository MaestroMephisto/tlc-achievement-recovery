// Versioned catalog. Experimental trials resolve profiles here and validate the save layout separately.
import data from "./objectives.json" with { type: "json" };
import { REPAIRS } from "./catalog";
import { check } from "./save-json";

export const OBJECTIVE_CATEGORIES = ["steam-base", "steam-dlc", "ubisoft-core"] as const;
const COVERAGE = ["supported", "experimental", "unknown"] as const;
const NEXT_STEPS = ["see-card", "verify-in-game", "isolated-kill", "no-mapping", "insufficient-evidence", "dlc-observe", "dlc-memory"] as const;
const ROLES = ["condition", "action", "conversation"] as const;
const SOURCES = ["player-playthrough", "structural-zip-check"] as const;
const OUTCOMES = ["succeeded", "failed", "not-tested-in-game"] as const;

export type ObjectiveCategory = typeof OBJECTIVE_CATEGORIES[number];
export type Coverage = typeof COVERAGE[number];
export type NextStep = typeof NEXT_STEPS[number];
export type StepRole = typeof ROLES[number];
export type EvidenceOutcome = typeof OUTCOMES[number];

export type ObjectiveProfile =
    | { kind: "unmapped" }
    | { kind: "steps"; quest: { guid: string; name?: string }; steps: { id: number; role: StepRole }[] }
    | { kind: "name-prefix"; quest: { name: string }; prefix: string };

export interface CatalogObjective {
    id: string;
    title: string;
    category: ObjectiveCategory;
    coverage: Coverage;
    nextStep: NextStep;
    repairId?: string;
    profile?: ObjectiveProfile;
    rejectedSignals?: { signal: string; reason: string }[];
}

export interface Evidence {
    id: string;
    trialId: string;
    objectiveId: string;
    sourceType: typeof SOURCES[number];
    outcome: EvidenceOutcome;
    observation: string;
}

export interface Catalog {
    schemaVersion: 1;
    scope: { included: ObjectiveCategory[]; excluded: string[]; note: string };
    objectives: CatalogObjective[];
    evidenceDataset: { origin: string; level: string; independentReplication: boolean; note: string };
    evidence: Evidence[];
}

type Fields = Record<string, unknown>;

function object(value: unknown, label: string): Fields {
    check(value !== null && typeof value === "object" && !Array.isArray(value), "Expected " + label);
    return value as Fields;
}

function list(value: unknown, label: string): unknown[] {
    check(Array.isArray(value), "Expected " + label);
    return value;
}

function text(value: unknown, label: string): string {
    check(typeof value === "string" && value.length > 0, "Expected " + label);
    return value;
}

function member(value: unknown, allowed: readonly string[], label: string) {
    check(typeof value === "string" && allowed.includes(value), "Unsupported " + label);
}

function uniqueId(value: unknown, seen: Set<string>) {
    const id = text(value, "catalog ID");
    check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && !seen.has(id), "Invalid or duplicate catalog ID: " + id);
    seen.add(id);
    return id;
}

function validateProfile(value: unknown, rejected: string[]) {
    const profile = object(value, "objective profile");
    if (profile.kind === "unmapped") {
        check(Object.keys(profile).length === 1, "An unmapped profile cannot name save records");
        return;
    }
    const quest = object(profile.quest, "profile quest");
    if (profile.kind === "steps") {
        check(/^[0-9a-f]{32}$/.test(text(quest.guid, "quest GUID")), "Invalid quest GUID");
        const ids = new Set<number>();
        for (const item of list(profile.steps, "profile steps")) {
            const step = object(item, "profile step");
            check(typeof step.id === "number" && Number.isSafeInteger(step.id) && step.id >= 0 && !ids.has(step.id),
                "Invalid or duplicate profile step");
            ids.add(step.id);
            member(step.role, ROLES, "step role");
        }
        check(ids.size > 0, "A step profile needs at least one step");
    } else {
        check(profile.kind === "name-prefix", "Unsupported profile kind");
        text(quest.name, "quest name");
        text(profile.prefix, "step prefix");
    }
    const name = typeof quest.name === "string" ? quest.name.toLowerCase() : "";
    check(rejected.every(signal => !name.includes(signal.toLowerCase())), "A profile uses a rejected signal");
}

export function validateCatalog(value: unknown): Catalog {
    const root = object(value, "catalog");
    check(root.schemaVersion === 1, "Unsupported catalog schema version");
    const scope = object(root.scope, "catalog scope");
    const included = list(scope.included, "included categories");
    check(included.length === OBJECTIVE_CATEGORIES.length && OBJECTIVE_CATEGORIES.every(category => included.includes(category)),
        "Catalog scope does not match the objective categories");
    list(scope.excluded, "excluded categories").forEach(category => text(category, "excluded category"));
    text(scope.note, "scope note");
    const dataset = object(root.evidenceDataset, "evidence dataset");
    text(dataset.origin, "evidence origin");
    text(dataset.level, "evidence level");
    text(dataset.note, "evidence note");
    check(typeof dataset.independentReplication === "boolean", "Expected replication status");

    const objectives = new Set<string>();
    const repairIds = new Set<string>();
    for (const item of list(root.objectives, "catalog objectives")) {
        const objective = object(item, "catalog objective");
        const id = uniqueId(objective.id, objectives);
        text(objective.title, "objective title");
        member(objective.category, OBJECTIVE_CATEGORIES, "objective category");
        member(objective.coverage, COVERAGE, "coverage");
        member(objective.nextStep, NEXT_STEPS, "next step");
        check(objective.coverage !== "supported" || objective.repairId !== undefined,
            "A supported objective needs a repair");
        if (objective.repairId !== undefined) {
            check(objective.coverage === "supported" && objective.repairId === id,
                "Only a supported objective may reference its own repair");
            repairIds.add(id);
        }
        const rejected = list(objective.rejectedSignals ?? [], "rejected signals")
            .map(entry => text(object(entry, "rejected signal").signal, "rejected signal"));
        if (objective.profile !== undefined) {
            validateProfile(objective.profile, rejected);
            check(objective.coverage !== "unknown" || object(objective.profile, "profile").kind === "unmapped",
                "An unknown objective cannot have a save mapping");
        }
    }

    check(repairIds.size === REPAIRS.length && REPAIRS.every(repair => repairIds.has(repair.id)),
        "Catalog repair references do not match the available repairs");

    const evidence = new Set<string>();
    for (const item of list(root.evidence, "catalog evidence")) {
        const entry = object(item, "evidence entry");
        uniqueId(entry.id, evidence);
        check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text(entry.trialId, "trial ID")), "Invalid trial ID");
        check(objectives.has(text(entry.objectiveId, "evidence target")), "Evidence targets a missing objective");
        member(entry.sourceType, SOURCES, "evidence source");
        member(entry.outcome, OUTCOMES, "evidence outcome");
        check(entry.sourceType !== "structural-zip-check" || entry.outcome === "not-tested-in-game",
            "A structural check cannot record an in-game result");
        text(entry.observation, "evidence observation");
    }
    return value as Catalog;
}

export const CATALOG = validateCatalog(data);

export type HistoricalResult = "succeeded" | "failed" | "mixed" | "structural-only" | "none";

/** Combines past entries for one objective. It does not change coverage or describe the current save. */
export function combinedResult(objectiveId: string, catalog: Catalog = CATALOG): HistoricalResult {
    const outcomes = new Set(catalog.evidence.filter(entry => entry.objectiveId === objectiveId)
        .map(entry => entry.outcome));
    if (outcomes.has("succeeded") && outcomes.has("failed")) return "mixed";
    if (outcomes.has("succeeded")) return "succeeded";
    if (outcomes.has("failed")) return "failed";
    return outcomes.has("not-tested-in-game") ? "structural-only" : "none";
}
