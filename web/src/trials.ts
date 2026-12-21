import dlcLayouts from "./dlc-layouts.json";
import { CATALOG } from "./objectives";
import type { CatalogObjective } from "./objectives";
import { CANDIDATE_STATS } from "./observations";
import type { Trial } from "./protocol";
import { elementMap, RecoveryModel, setState } from "./recovery";
import { BOSSES } from "./recovery-suggestions";
import { check } from "./save-json";
import type { SaveObject } from "./save-json";

// Sequence IDs and action names observed in completed base-game quests.
// Only the flat, explicitly bounded part of a story quest may be replayed.
interface Layout {
    sequence: number;
    action: string;
    tail?: number; // last linear step, before any nested branches
}
const layouts: Record<string, Layout> = {
    "a-warriors-end": { sequence: 32, action: "Achievement", tail: 13 },
    "the-true-moon": { sequence: 33, action: "Achievement", tail: 32 },
    "written-in-the-sand": { sequence: 101, action: "Achievement", tail: 33 },
    "cyras-last-hope": { sequence: 3, action: "" },
    "spectre-of-the-seas": { sequence: 3, action: "" },
    "deadly-trap": { sequence: 5, action: "Stat_DeadlyTrap_KillNMYInSpikes" },
    "natural-resources": { sequence: 5, action: "Stats_ShinyRocks_CollectOre_End" },
    "betrayal": { sequence: 4, action: "Achievement_Betrayal_KillNMYWithWarpedOne" },
    "blessing-of-shamshir": { sequence: 6, action: "ActionStats_SharpTool" },
    "charitable-soul": { sequence: 13, action: "Stats_CharitableSoul_CompleteEverySideQuest" },
    "elixir-of-gods": { sequence: 4, action: "Stats_Soltice_HoamaFragments" },
    "glory-of-faravahar": { sequence: 4, action: "Stats_Wisdom_TheNecklaceFullyUpgraded" },
    "tools-of-a-prophet": { sequence: 4, action: "Stat_Scholar_CollectAllStoneOfKnowledge" },
    "tree-of-life": { sequence: 12, action: "Stats_TreeOfLife_SomaHead" },
    "warrior-within": { sequence: 14, action: "Stat_WarriorWithin_UsedAllZoneAbiliies" },
};

interface Plan {
    trial: Trial;
    quest: SaveObject;
    steps: Map<number, SaveObject>;
    edits: Map<number, SaveObject>;
    stat?: SaveObject;
}

function resolve(model: RecoveryModel, objective: CatalogObjective): Plan[] {
    const { id, profile } = objective;
    const dlc = objective.category === "steam-dlc" && Object.hasOwn(dlcLayouts, id)
        ? dlcLayouts[id as keyof typeof dlcLayouts] : undefined;
    if ((!dlc && objective.category !== "steam-base") || !profile || profile.kind === "unmapped") return [];
    const warrior = id === "warrior-within";
    if (!warrior && profile.kind !== "steps") return [];
    const guid = profile.kind === "steps" ? profile.quest.guid : "7efa1c3aa35d06e4dadc41202128c94d";
    const matches = model.quests.filter(q => q.m_GUID === guid);
    if (matches.length !== 1) return [];
    const quest = matches[0];
    const boss = BOSSES.has(id);
    const layout: Layout | undefined = dlc ? { sequence: dlc.sequence, action: "" } : layouts[id] ?? (boss ? {
        sequence: id === "fists-and-arrows" ? 12 : id === "the-white-lion" ? 10 : 4,
        action: "Achievement",
    } : undefined);
    if (!layout) return [];
    const { sequence, tail } = layout;
    const steps = elementMap(quest);
    const step = (key: number) => {
        const element = steps.get(key);
        check(element, "Missing quest step");
        return element;
    };
    const named = (key: number) => step(key).m_elementName;
    const ended = (key: number) => step(key).m_currentState === "Ended";
    if (steps.size !== sequence + 1 || !String(named(sequence)).startsWith("ContentSequenceOf_")) return [];
    for (let key = 0; key <= sequence; key++) {
        const e = step(key);
        if (typeof e.m_currentState !== "string" || typeof e.m_logInfoState !== "string"
            || typeof e.m_waitForCondition !== "boolean" || !Number.isSafeInteger(e.m_currentCount)) return [];
    }
    const conditions = profile.kind === "steps"
        ? profile.steps.filter(s => s.role !== "action").map(s => s.id)
        : Array.from({ length: 10 }, (_, i) => i + 4);
    const action = profile.kind === "steps" ? profile.steps.find(s => s.role === "action")?.id : 2;
    if (!action || !conditions.length) return [];
    if (dlc) {
        if (quest.m_isSilent !== dlc.silent || quest.m_isAnAchievement !== dlc.achievement
            || (dlc.quest && quest.m_elementName !== dlc.quest)
            || Object.entries(dlc.markers).some(([i, name]) => named(Number(i)) !== name)
            || named(sequence) !== "ContentSequenceOf_" + String(named(0))) return [];
    } else if (named(action) !== layout.action) return [];
    if (boss && (!/\bdeath\b/i.test(String(named(conditions[0]))) || (!tail && quest.m_isSilent !== true))) return [];
    if (id === "a-warriors-end" && named(15) !== "CHECK ARDASHIR DEATH") return [];
    if (id === "the-true-moon" && named(27) !== "Check End Conv TOW") return [];
    if (id === "written-in-the-sand" && named(25) !== "UI Notif Quest End") return [];
    if (warrior && (named(9) !== "Focus Anti Air" || !conditions.every(key => String(named(key)).startsWith("Focus ")))) return [];
    const visit = id === "spectre-of-the-seas" || id === "cyras-last-hope";
    if (visit && (quest.m_isSilent !== true || quest.m_elementName !== profile.quest.name
        || named(1) !== (id === "cyras-last-hope" ? "trophie" : ""))) return [];
    const hash = CANDIDATE_STATS[id];
    if (hash !== undefined && named(4) !== (id === "deadly-trap"
        ? "Stat_DeadlyTrap_KillNMYInSpikes" : "Stats_ShinyRocks_CollectOre_Loop")) return [];

    // Build independent edits without mutating the model or trusting client-provided step IDs.
    const plans: Plan[] = [];
    function plan(method: Trial["method"], stat?: SaveObject) {
        const edits = new Map<number, SaveObject>();
        plans.push({ trial: { objectiveId: id, method }, quest, steps, edits, stat });
        return (key: number, state: string, wait = false, log = "NotStarted", count = 0) => {
            const original = step(key);
            const copy = { ...original };
            setState(copy, state, wait, log, count);
            if (Object.keys(copy).some(field => copy[field] !== original[field])) edits.set(key, copy);
        };
    }

    if (dlc) {
        // Only replay one candidate step in a completed quest. Keep every condition intact.
        if (![0, sequence, ...conditions].every(ended)) return [];
        if (id === "the-dead-die-twice") {
            if (![12, 13, 16, 21].every(ended)) return [];
            replay("dlcAfterBoss", 12, 12);
            replay("dlcQuestEnd", 16, 16);
        } else {
            if (action !== 2 || !ended(1) || !ended(2)) return [];
            replay(dlc.achievement ? "replay" : "dlcStep", 2, 2);
        }
        return plans;
    }

    // A pending condition can be reloaded, but cannot justify skipping a fight or awarding progress.
    if (!conditions.every(ended)) {
        const waiting = conditions.filter(key => step(key).m_currentState === "Started" && step(key).m_waitForCondition);
        if (step(0).m_currentState !== "Started" || step(sequence).m_currentState !== "Started"
            || !waiting.length || step(action).m_currentState !== "Unavailable") return [];
        const edit = plan("refresh");
        for (const key of waiting) edit(key, "DataNotLoaded", false, "NotStarted", Number(step(key).m_currentCount));
        return plans;
    }
    if (!ended(0) || !ended(sequence) || !ended(action)) {
        // A stalled action can follow a recorded kill. Do not reset counters or later quest
        // steps while the original sequence is still in progress.
        if ([0, sequence].every(key => ended(key) || step(key).m_currentState === "Started")
            && ["Started", "Unavailable", "NotStarted", "DataNotLoaded"].includes(String(step(action).m_currentState))) {
            replay("replay", action, action);
        }
        return plans;
    }

    if (hash !== undefined) {
        const entries = model.statistics.filter(s => s.m_hashCodeStatData === hash);
        const value = entries[0]?.m_value;
        const joint = entries.length === 1 && ((typeof value === "number" && Number.isSafeInteger(value)) ||
            typeof value === "bigint") && value >= 5;
        if (joint) rearm("counter", entries[0]);
        rearm("condition");
    }
    // Preserve completed conditions, including all recorded deaths and conversations.
    function replay(method: Trial["method"], first: number, last: number) {
        const edit = plan(method);
        edit(0, "Started");
        edit(sequence, "Started");
        edit(first, "DataNotLoaded");
        for (let key = first + 1; key <= last; key++) edit(key, "Unavailable");
    }
    replay("replay", action, action);
    if (boss || tail) {
        const last = tail ?? sequence - 1;
        const followUps = Array.from({ length: last - action }, (_, i) => step(action + i + 1));
        if (followUps.some(e => e.m_currentState !== "Unavailable")) replay("sequence", action, last);
    } else if (hash === undefined) {
        rearm(warrior ? "surge" : visit ? "visit" : "recheck");
    }

    function rearm(method: Trial["method"], stat?: SaveObject) {
        const edit = plan(method, stat);
        edit(0, "Started");
        edit(sequence, "Started", true);
        const grouped = conditions.length > 1;
        edit(1, "Started", true, grouped ? "NotStarted" : "Started", hash === undefined ? 0 : 4);
        for (let key = 2; key < sequence; key++) {
            if (conditions.includes(key)) {
                // Recreate the observed pre-award Athra state, keeping nine uses intact.
                if (!warrior || key === 9) edit(key, "Started", true, "Started");
            } else {
                edit(key, "Unavailable");
            }
        }
    }
    return plans;
}

function plansFor(model: RecoveryModel, objective: CatalogObjective) {
    try {
        return resolve(model, objective).filter(plan => plan.edits.size > 0);
    } catch {
        // Missing or duplicate steps in this quest do not disable independent objectives.
        return [];
    }
}

export function availableTrials(text: string): Trial[] {
    const model = new RecoveryModel(text);
    return CATALOG.objectives.flatMap(objective => plansFor(model, objective).map(plan => plan.trial));
}

export function applyTrial(text: string, trial: Trial) {
    const model = new RecoveryModel(text);
    const entry = CATALOG.objectives.find(o => o.id === trial.objectiveId);
    const plan = entry && plansFor(model, entry).find(p => p.trial.method === trial.method);
    check(plan, "Trial unavailable for this active save");
    const { quest, steps, edits, stat } = plan;
    const changes: string[] = [];
    for (const [id, after] of edits) {
        const before = steps.get(id)!;
        const fields = Object.keys(after).filter(key => before[key] !== after[key])
            .map(key => key + " " + String(before[key]) + " → " + String(after[key]));
        changes.push("#" + id + " " + String(before.m_elementName) + " · " + fields.join(", "));
        Object.assign(before, after);
    }
    model.document.recordChange(quest, entry.title + " / " + trial.method);
    if (stat) {
        changes.push("stat " + String(stat.m_hashCodeStatData) + " · " + String(stat.m_value) + " → 4");
        stat.m_value = 4;
        model.document.recordChange(stat, "candidate statistic");
    }
    return { text: model.document.verifiedOutput(), changes };
}
