// Read-only quest observations. Independent of repairs: no FixId, patches or eligibility.
import { baseLayout } from "./base-layout";
import { CATALOG } from "./objectives";
import type { ObjectiveProfile, StepRole } from "./objectives";
import { check, isRecord, records, SaveDocument } from "./save-json";
import type { SaveObject, SaveValue } from "./save-json";

export type UnknownReason =
    | "no-mapping" | "unreadable" | "missing-quest" | "ambiguous-quest" | "missing-step" | "ambiguous-step";

export interface ObservedStep {
    id: string;
    role: StepRole | "named";
    name?: string;
    state: string;
}

type Result =
    | { status: "observed"; steps: ObservedStep[]; rootState?: string }
    | { status: "unknown"; reason: UnknownReason };

export type Observation = (Extract<Result, { status: "observed" }> & {
    objectiveId: string;
    statistic?: { id: number; value: string };
}) | (Extract<Result, { status: "unknown" }> & { objectiveId: string });

function only(items: SaveObject[], matches: (item: SaveObject) => boolean) {
    const found = items.filter(matches);
    check(found.length === 1, "Missing or ambiguous save record");
    return found[0];
}

function managerFrames(source: string | SaveDocument): SaveObject[] | undefined {
    try {
        const data = (typeof source === "string" ? new SaveDocument(source) : source).data;
        check(isRecord(data), "Expected save object");
        const manager = only(records(data.m_list, "scenes"), scene => scene.m_sceneName === "GameManager");
        const entity = only(records(manager.m_entities, "manager entities"),
            item => Object.hasOwn(item, "m_frames"));
        return records(entity.m_frames, "manager frames");
    } catch {
        return undefined;
    }
}

function frameOf(frames: SaveObject[] | undefined, type: string) {
    const matches = frames?.filter(frame => typeof frame["@type"] === "string" && frame["@type"].endsWith(type));
    return matches?.length === 1 ? matches[0] : undefined;
}

function candidateStat(frame: SaveObject | undefined, objectiveId: string) {
    const id = baseLayout(objectiveId)?.stat;
    const entries = frame?.m_gameStatsSaves;
    if (id === undefined || !Array.isArray(entries)) return;
    const matches = entries.filter(entry => isRecord(entry) && entry.m_hashCodeStatData === id);
    const value = matches.length === 1 && isRecord(matches[0]) ? identifier(matches[0].m_value) : undefined;
    if (value !== undefined) return { id, value };
}

// Step IDs are compared as strings so 64-bit values never collapse into one Number.
function identifier(value: SaveValue | undefined) {
    if (typeof value === "bigint" || (typeof value === "number" && Number.isSafeInteger(value))) {
        return String(value);
    }
}

function unknown(reason: UnknownReason): Result {
    return { status: "unknown", reason };
}

function observe(profile: ObjectiveProfile, quests: SaveObject[] | undefined): Result {
    if (profile.kind === "unmapped") return unknown("no-mapping");
    if (!quests) return unknown("unreadable");

    // Step profiles use the GUID. Warrior Within uses the exact internal
    // quest name before filtering its conditions by prefix.
    const matches = quests.filter(quest => profile.kind === "steps"
        ? quest.m_GUID === profile.quest.guid
        : quest.m_elementName === profile.quest.name);
    if (matches.length !== 1) return unknown(matches.length ? "ambiguous-quest" : "missing-quest");

    const elements = matches[0].m_questElementsFlatList;
    if (!Array.isArray(elements)) return unknown("unreadable");
    const byId = new Map<string, SaveObject>();
    for (const element of elements) {
        if (element === null) continue;
        if (!isRecord(element)) return unknown("unreadable");
        const id = identifier(element.m_saveID);
        if (id === undefined) return unknown("unreadable");
        if (byId.has(id)) return unknown("ambiguous-step");
        byId.set(id, element);
    }

    const targets = profile.kind === "steps"
        ? profile.steps.map(step => ({ id: String(step.id), role: step.role, element: byId.get(String(step.id)) }))
        : [...byId].filter(([, element]) => typeof element.m_elementName === "string"
            && element.m_elementName.startsWith(profile.prefix))
            .map(([id, element]) => ({ id, role: "named" as const, element }));
    if (targets.length === 0) return unknown("missing-step");

    const steps: ObservedStep[] = [];
    for (const { id, role, element } of targets) {
        if (!element) return unknown("missing-step");
        const state = element.m_currentState;
        if (typeof state !== "string" || !state) return unknown("unreadable");
        const name = typeof element.m_elementName === "string" ? element.m_elementName : undefined;
        steps.push({ id, role, name, state });
    }
    const rootState = byId.get("0")?.m_currentState;
    return { status: "observed", steps, rootState: typeof rootState === "string" ? rootState : undefined };
}

export function observeSave(source: string | SaveDocument): Observation[] {
    const frames = managerFrames(source);
    const data = frameOf(frames, "QuestSaveDataFrame")?.m_Data;
    const items = Array.isArray(data) ? data.filter(item => item !== null) : undefined;
    const quests = items?.every(isRecord) ? items : undefined;
    const stats = frameOf(frames, "GameStatsDataFrame");
    return CATALOG.objectives.flatMap(({ id, profile }): Observation[] => {
        if (!profile) return [];
        const result = observe(profile, quests);
        return [result.status === "observed"
            ? { objectiveId: id, ...result, statistic: candidateStat(stats, id) }
            : { objectiveId: id, ...result }];
    });
}
