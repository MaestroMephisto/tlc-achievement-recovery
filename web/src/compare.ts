import type { Category, Change, Comparison } from "./protocol";

type SaveRecord = Record<string, unknown>;
type Scalar = string | number | boolean | bigint;
type FieldNames = Readonly<Record<string, string>>;
type Pair = [SaveNode | undefined, SaveNode | undefined];

interface Value {
    category: Category;
    field: string;
    label: string;
    value: Scalar;
}

interface SaveNode {
    path: string;
    id?: string;
    fallback?: string;
    label?: string;
    values?: Value[];
    children?: SaveNode[];
}

const QUEST_FIELDS = {
    m_currentState: "State",
    m_waitForCondition: "Waiting for condition",
    m_logInfoState: "Quest log state",
    m_currentCount: "Count",
};

const UPGRADE_FIELDS = {
    m_potionEffectUpgrades: "Potion efficiency",
    m_potionCountUpgrades: "Potion capacity",
    m_potionCapacityUpgrades: "Potion capacity",
    m_swordUpgrades: "Sword upgrades",
    m_bowUpgrades: "Bow upgrades",
    m_chakramUpgrades: "Chakram upgrades",
    m_quiverUpgrades: "Quiver upgrades",
    m_amuletSlotUpgrades: "Amulet slots",
};

const WAVE_FIELDS = {
    m_IsWaveCleared: "Wave cleared",
    m_CurrentSpawnCount: "Spawn count",
    m_CurrentUnitsAliveCount: "Units alive",
    m_MaxUnitsAlivePossible: "Maximum units alive",
    m_CurrentSpawnIndex: "Spawn index",
    m_InitialDelayDone: "Initial delay complete",
    m_WaitRespawnPossible: "Waiting to respawn",
    m_isFinished: "Finished",
};

const ENCOUNTER_FIELDS = { m_isActive: "Active", m_isComplete: "Complete" };
const STAT_LABELS = new Map([
    ["871282877", "Air Dancer kills"],
    ["-1031447560", "Shock Trooper attacks"],
    ["459411207", "Crystals earned"],
]);
const MAX_CHANGES = 2_000;

function record(value: unknown): SaveRecord | undefined {
    return value !== null && typeof value === "object" && !Array.isArray(value)
        ? value as SaveRecord : undefined;
}

function records(value: unknown): SaveRecord[] {
    if (!Array.isArray(value)) return [];
    return value.map(record).filter(item => item !== undefined);
}

function identifier(value: unknown): string | undefined {
    if (typeof value === "string") return value || undefined;
    if (typeof value === "bigint" || (typeof value === "number" && Number.isSafeInteger(value))) {
        return String(value);
    }
}

function text(value: unknown): string | undefined {
    return typeof value === "string" && value ? value : undefined;
}

function scalar(value: unknown): Scalar | undefined {
    if (typeof value === "string" || typeof value === "boolean" || typeof value === "bigint") return value;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    const decimal = record(value);
    if (typeof decimal?.token === "string" && typeof decimal.value === "number"
        && Number.isFinite(decimal.value)) return decimal.value;
}

function values(source: SaveRecord, category: Category, fields: FieldNames): Value[] {
    return Object.entries(fields).flatMap(([field, label]) => {
        const value = scalar(source[field]);
        return value === undefined ? [] : [{ category, field, label, value }];
    });
}

function meaningful(node: SaveNode): boolean {
    return Boolean(node.values?.length || node.children?.some(meaningful));
}

function items(source: unknown, path: string): SaveNode[] {
    return records(source).flatMap(item => {
        const id = identifier(item.m_itemType);
        return id === undefined ? [] : [{
            path, id, label: id, values: values(item, "Inventory", { m_itemAmount: "Amount" }),
        }];
    });
}

function quests(source: unknown): SaveNode[] {
    return records(source).flatMap(quest => {
        const id = identifier(quest.m_GUID);
        const name = text(quest.m_elementName);
        if (id === undefined && name === undefined) return [];
        return [{
            path: "m_Data", id, fallback: name, label: name ?? id,
            values: values(quest, "Quests", QUEST_FIELDS),
            children: records(quest.m_questElementsFlatList).flatMap(element => {
                const elementId = identifier(element.m_saveID);
                return elementId === undefined ? [] : [{
                    path: "m_questElementsFlatList", id: elementId,
                    label: text(element.m_elementName) ?? `Step ${elementId}`,
                    values: values(element, "Quests", QUEST_FIELDS),
                }];
            }),
        }];
    });
}

function stats(source: unknown): SaveNode[] {
    return records(source).flatMap(stat => {
        const id = identifier(stat.m_hashCodeStatData);
        return id === undefined ? [] : [{
            path: "m_gameStatsSaves", id, label: STAT_LABELS.get(id) ?? `Statistic ${id}`,
            values: values(stat, "Statistics", { m_value: "Value" }),
        }];
    });
}

function wave(source: SaveRecord): boolean {
    return text(source["@type"])?.includes("WaveSpawner") === true
        || typeof source.m_IsWaveCleared === "boolean";
}

function waves(source: unknown): SaveNode[] {
    return records(source).filter(wave).map(spawner => ({
        path: "m_data", id: text(spawner["@type"]), fallback: "WaveSpawner",
        label: "Wave spawner", values: values(spawner, "Encounters", WAVE_FIELDS),
    }));
}

function components(source: SaveRecord): SaveNode[] {
    const entries = records(source.m_dataList);
    const hasWave = wave(source) || waves(source.m_data).length > 0
        || entries.some(entry => wave(entry) || records(entry.m_data).some(wave));
    return entries.flatMap(entry => {
        const progression = record(entry.m_progression);
        const vendor = record(entry.m_inventoryStateInfoData);
        const children = waves(entry.m_data);
        const isWave = wave(entry);
        const isEncounter = hasWave && (isWave || children.length > 0 || typeof entry.m_isActive === "boolean");
        const encounterValues = isEncounter ? values(entry, "Encounters", ENCOUNTER_FIELDS) : [];
        const role = progression ? "Player progression" : vendor ? "Vendor stock"
            : isWave ? "Wave spawner" : children.length ? "Encounter spawner" : "Encounter controller";
        const id = text(entry["@type"]);
        if (progression) {
            const inventory = record(progression.m_playerInventoryProgressionData);
            const upgrade = record(progression.m_playerUpgradeProgressionData);
            children.push({
                path: "m_progression", children: [
                    { path: "m_playerInventoryProgressionData", children: items(inventory?.m_inventory, "m_inventory") },
                    { path: "m_playerUpgradeProgressionData", values: upgrade && values(upgrade, "Upgrades", UPGRADE_FIELDS) },
                ],
            });
        }
        if (vendor) children.push({
            path: "m_inventoryStateInfoData", children: items(vendor.m_items, "m_items"),
        });
        const component: SaveNode = {
            path: "m_dataList", id, fallback: role, label: role, children,
            values: isWave ? [...encounterValues, ...values(entry, "Encounters", WAVE_FIELDS)] : encounterValues,
        };
        return meaningful(component) ? [component] : [];
    });
}

function frames(source: SaveRecord): SaveNode[] {
    return records(source.m_frames).map(frame => {
        const children = [...quests(frame.m_Data), ...stats(frame.m_gameStatsSaves), ...components(frame), ...waves(frame.m_data)];
        const roles = [
            Array.isArray(frame.m_Data) && "Quests",
            Array.isArray(frame.m_gameStatsSaves) && "Statistics",
            Array.isArray(frame.m_dataList) && "Components",
            (wave(frame) || Array.isArray(frame.m_data)) && "Encounter",
        ].filter(Boolean);
        return {
            path: "m_frames", id: text(frame["@type"]), fallback: roles.join("/") || "Frame",
            values: wave(frame) ? values(frame, "Encounters", WAVE_FIELDS) : undefined, children,
        };
    }).filter(meaningful);
}

function sceneId(scene: SaveRecord): string | undefined {
    return [
        "m_sceneGUID", "m_sceneGuid", "m_scenePersistentGUID", "m_scenePersistentGuid",
        "m_persistentSceneGUID", "m_persistentSceneGuid", "m_persistentGUID", "m_persistentGuid", "m_GUID",
    ].map(field => identifier(scene[field])).find(id => id !== undefined);
}

function scenes(source: SaveRecord): SaveNode[] {
    return records(source.m_list).flatMap(scene => {
        const id = sceneId(scene);
        const name = text(scene.m_sceneName);
        if (id === undefined && name === undefined) return [];
        return [{
            path: "m_list", id, fallback: name, label: name ?? id,
            children: records(scene.m_entities).map(entity => {
                const objectId = identifier(entity.m_objectGUID);
                return {
                    path: "m_entities", id: objectId,
                    fallback: objectId === undefined ? "Entity" : undefined, children: frames(entity),
                };
            }).filter(meaningful),
        }];
    }).filter(meaningful);
}

function group<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
    const groups = new Map<string, T[]>();
    for (const item of items) {
        const id = key(item);
        const bucket = groups.get(id);
        if (bucket) bucket.push(item);
        else groups.set(id, [item]);
    }
    return groups;
}

function keys<T>(left: Map<string, T>, right: Map<string, T>): string[] {
    return [...new Set([...left.keys(), ...right.keys()])].sort();
}

function nodeKey(node: SaveNode): string {
    return JSON.stringify([node.path, node.id !== undefined, node.id ?? node.fallback]);
}

function normalized(value: Scalar | undefined): string | undefined {
    if (typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
    if (typeof value === "number" && Number.isInteger(value)) return String(BigInt(value));
    return value === undefined ? undefined : String(value);
}

function signature(node: SaveNode): string {
    const fields = node.values?.map(field => [field.field, normalized(field.value)]) ?? [];
    const children = node.children?.map(signature).sort() ?? [];
    return `[${nodeKey(node)},${JSON.stringify(node.label ?? "")},${JSON.stringify(fields)},[${children.join(",")}]]`;
}

function pairBy(
    left: SaveNode[], right: SaveNode[], getKey: (node: SaveNode) => string, pairs: Pair[],
    noteAmbiguity?: () => void,
): [SaveNode[], SaveNode[]] {
    const a = group(left, getKey);
    const b = group(right, getKey);
    const restA: SaveNode[] = [];
    const restB: SaveNode[] = [];
    for (const key of keys(a, b)) {
        const l = a.get(key) ?? [];
        const r = b.get(key) ?? [];
        if (l.length > 1 || r.length > 1) noteAmbiguity?.();
        const length = Math.min(l.length, r.length);
        for (let i = 0; i < length; i++) pairs.push([l[i], r[i]]);
        for (let i = length; i < l.length; i++) restA.push(l[i]);
        for (let i = length; i < r.length; i++) restB.push(r[i]);
    }
    return [restA, restB];
}

function pairGroup(left: SaveNode[], right: SaveNode[], pairs: Pair[]): [SaveNode[], SaveNode[]] {
    if (left.length === 1 && right.length === 1) {
        pairs.push([left[0], right[0]]);
        return [[], []];
    }
    if (left.length + right.length <= 1) return [left, right];
    // Cancel equal records before pairing the remaining duplicates in signature order.
    const [a, b] = pairBy(left, right, signature, pairs);
    const length = Math.min(a.length, b.length);
    for (let i = 0; i < length; i++) pairs.push([a[i], b[i]]);
    return [a.slice(length), b.slice(length)];
}

function pairNodes(left: SaveNode[], right: SaveNode[], noteAmbiguity: () => void): Pair[] {
    const a = group(left, nodeKey);
    const b = group(right, nodeKey);
    const pairs: Pair[] = [];
    const pendingA: SaveNode[] = [];
    const pendingB: SaveNode[] = [];
    for (const key of keys(a, b)) {
        const first = a.get(key) ?? [];
        const next = b.get(key) ?? [];
        if (first.length > 1 || next.length > 1) noteAmbiguity();
        const [l, r] = pairGroup(first, next, pairs);
        for (const node of l) pendingA.push(node);
        for (const node of r) pendingB.push(node);
    }
    // A name can connect two records if one snapshot lacks its persistent identifier.
    const alias = (node: SaveNode) => JSON.stringify([node.path, node.fallback]);
    const [identifiedA, unnamedB] = pairBy(
        pendingA.filter(node => node.id !== undefined && node.fallback !== undefined),
        pendingB.filter(node => node.id === undefined && node.fallback !== undefined), alias, pairs, noteAmbiguity,
    );
    const [unnamedA, identifiedB] = pairBy(
        pendingA.filter(node => node.id === undefined && node.fallback !== undefined),
        pendingB.filter(node => node.id !== undefined && node.fallback !== undefined), alias, pairs, noteAmbiguity,
    );
    for (const node of [...identifiedA, ...unnamedA, ...pendingA.filter(node => node.fallback === undefined)]) {
        pairs.push([node, undefined]);
    }
    for (const node of [...identifiedB, ...unnamedB, ...pendingB.filter(node => node.fallback === undefined)]) {
        pairs.push([undefined, node]);
    }
    return pairs;
}

function nodePath(node: SaveNode): string {
    const id = node.id ?? node.fallback;
    return id === undefined ? node.path : `${node.path}[${JSON.stringify(id)}]`;
}

function show(value: Scalar | undefined, other: Scalar | undefined): string | null {
    // Keep ordinary labels readable. Quote strings when the JSON type changes.
    if (typeof value === "string" && other !== undefined && typeof other !== "string") {
        return JSON.stringify(value);
    }
    return value === undefined ? null : String(value);
}

export function compareSaves(left: unknown, right: unknown): Comparison {
    const changes: Change[] = [];
    const warnings: string[] = [];
    const a = record(left);
    const b = record(right);
    if (!Array.isArray(a?.m_list) || !Array.isArray(b?.m_list)) {
        return { changes, warnings: ["Both saves must contain a scene list to compare progress."] };
    }
    let skipped = 0;
    let ambiguous = false;
    function noteAmbiguity() { ambiguous = true; }
    function compareNodes(l: SaveNode[], r: SaveNode[], parentPath = "", parentLabels: string[] = []) {
        const occurrences = new Map<string, number>();
        for (const [before, after] of pairNodes(l, r, noteAmbiguity)) {
            const node = after ?? before!;
            const segment = nodePath(before?.id === undefined ? node : before);
            const occurrence = (occurrences.get(segment) ?? 0) + 1;
            occurrences.set(segment, occurrence);
            const path = `${parentPath}${segment}${occurrence > 1 ? `#${occurrence}` : ""}`;
            const labels = node.label ? [...parentLabels, node.label] : parentLabels;
            const fieldsA = new Map(before?.values?.map(field => [field.field, field]));
            const fieldsB = new Map(after?.values?.map(field => [field.field, field]));
            for (const key of keys(fieldsA, fieldsB)) {
                const first = fieldsA.get(key);
                const next = fieldsB.get(key);
                if (normalized(first?.value) === normalized(next?.value)) continue;
                if (changes.length === MAX_CHANGES) {
                    skipped++;
                    continue;
                }
                const field = next ?? first!;
                const fieldPath = `${path}.${key}`;
                changes.push({
                    category: field.category, key: fieldPath, field: fieldPath,
                    label: [...labels, field.label].join(" · "),
                    before: show(first?.value, next?.value), after: show(next?.value, first?.value),
                });
            }
            if (before?.children?.length || after?.children?.length) {
                compareNodes(before?.children ?? [], after?.children ?? [], `${path}.`, labels);
            }
        }
    }
    compareNodes(scenes(a), scenes(b));
    if (ambiguous) warnings.push("Some records share an identifier or fallback name. Those pairings may be ambiguous.");
    if (skipped) warnings.push(`Showing the first ${MAX_CHANGES} changes. ${skipped} more were omitted.`);
    return { changes, warnings };
}
