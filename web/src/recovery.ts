import { REPAIRS } from "./catalog";
import type { FixId, Objective, Progress } from "./protocol";
import { addInteger, array, check, isRecord, numeric, record, records, SaveDocument, SaveFloat } from "./save-json";
import type { SaveObject, SaveValue } from "./save-json";

const COUNTERS = {
    "air-dancer": ["!AirDancer_KillNMEInTheAir", 5, 871282877, 30],
    "shock-trooper": ["!Fearless_DoOpportunityAttacks", 4, -1031447560, 20],
    crystals: ["!SpoilOfWar_EarnCrystals", 5, 459411207, 10000],
} as const;
const BOSSES = {
    maneater: "!MANTICORE MANAGEMENT",
    "parallel-universe": "!QUEST1002_Silent_Achievement_CorruptedSargon",
} as const;
const CRAB = "!Giant Crab Boss Management";
const WARRIORS = ["!Lost Warrior Bomberman Death", "!Lost Warrior Tower"];
const ATHRA = "!Silent Quest : Achievmeent WarriorWithin";
const LW = "I guerrieri smarriti";
const LW_GUID = "76cc870c18c33c74e861dc0cb0de6131";
const LW_ALL = "!ALL LW DEAD";
const LW_FOREST = "!LOST WARRIOR HYR AUT MANAGEMENT";
const SPAWNERS = {
    crab: ["CIT_DEP02_05_crabboss_Design", 742099620],
    depths: ["CIT_DEP_13_LostWarrior_Design", -2040978],
    tower: ["NEC_TOW_07_Lost_Warrior_Design", -1288573194],
} as const;
const POTIONS = [1, 2, 3].map(i => "GearUpgrade_PotionHealingEffect_PackShop" + i);
const TAGS = new Set([
    ...Array.from({ length: 8 }, (_, i) => "QuestItem_DogTagLostWarrior_0" + (i + 1)),
    "QuestItem_DogTagLostWarrior_Ardashir",
]);

function one(items: SaveObject[], matches: (item: SaveObject) => boolean, label: string) {
    const found = items.filter(matches);
    check(found.length === 1, "Expected exactly one " + label + "; found " + found.length);
    return found[0];
}

function stateFields(element: SaveObject, state: string, wait = false, log = "NotStarted", count = 0) {
    const fields = {
        m_currentState: state, m_waitForCondition: wait, m_logInfoState: log, m_currentCount: count,
    };
    check(Object.keys(fields).every(key => Object.hasOwn(element, key)), "Unexpected quest element layout");
    return fields;
}

export function setState(...args: Parameters<typeof stateFields>) {
    Object.assign(args[0], stateFields(...args));
}

// Each check builds its own edits. Only an explicit repair mutates the parsed
// objects, whose identities also identify their original JSON source ranges.
class RepairPlan {
    readonly edits: [SaveObject, SaveObject][] = [];
    readonly targets: [SaveObject, string][] = [];

    state(...args: Parameters<typeof stateFields>) {
        this.edits.push([args[0], stateFields(...args)]);
    }
}

export function elementMap(quest: SaveObject) {
    const byId = new Map<number, SaveObject>();
    for (const element of records(quest.m_questElementsFlatList, "quest elements")) {
        const id = element.m_saveID;
        check(typeof id === "number" && Number.isSafeInteger(id) && !byId.has(id),
            "Invalid or duplicate quest element ID");
        byId.set(id, element);
    }
    return byId;
}

function consecutive(byId: Map<number, SaveObject>, count: number) {
    return byId.size === count && Array.from({ length: count }, (_, id) => byId.has(id)).every(Boolean);
}

function completeQuest(quest: SaveObject) {
    const elements = [...elementMap(quest).values()];
    check(elements[0]?.m_saveID === 0 && elements[0].m_currentState === "Ended",
        String(quest.m_elementName) + " is not recorded as completed");
    return elements;
}

function endedSilent(quest: SaveObject, elements: SaveObject[]) {
    return quest.m_isSilent === true && elements.every(element => element.m_currentState === "Ended");
}

function deathSequence(elements: SaveObject[]) {
    return String(elements[1]?.m_elementName ?? "").startsWith("ContentSequenceOf_")
        && elements[2]?.m_saveID === 1
        && String(elements[2]?.m_elementName ?? "").toLowerCase().includes("death");
}

export class RecoveryModel {
    readonly document: SaveDocument;
    private readonly levels: SaveObject[];
    readonly quests: SaveObject[];
    readonly statistics: SaveObject[];
    private readonly player: SaveObject;

    constructor(text: string) {
        this.document = new SaveDocument(text);
        const data = record(this.document.data, "save object");
        this.levels = records(data.m_list, "scenes");
        const manager = one(this.levels, scene => scene.m_sceneName === "GameManager", "GameManager");
        const managerEntity = one(records(manager.m_entities, "manager entities"),
            entity => Object.hasOwn(entity, "m_frames"), "manager entity");
        const frames = records(managerEntity.m_frames, "manager frames");
        const questFrame = one(frames, frame => String(frame["@type"] ?? "").endsWith("QuestSaveDataFrame"), "quest frame");
        const statFrame = one(frames, frame => String(frame["@type"] ?? "").endsWith("GameStatsDataFrame"), "statistics frame");
        this.quests = records(questFrame.m_Data, "quests");
        this.statistics = records(statFrame.m_gameStatsSaves, "statistics");
        const entities = one(this.levels, scene => scene.m_sceneName === "EntitiesManager", "EntitiesManager");
        const components = records(entities.m_entities, "entity records").flatMap(entity =>
            records(entity.m_frames ?? [], "entity frames").flatMap(frame => records(frame.m_dataList ?? [], "components")));
        this.player = record(one(components, component => Object.hasOwn(component, "m_progression"),
            "player progression").m_progression, "player progression");
    }

    private quest(name: string) {
        return one(this.quests, quest => name === LW ? quest.m_GUID === LW_GUID : quest.m_elementName === name, name);
    }

    private stat(hash: number) {
        return one(this.statistics, stat => stat.m_hashCodeStatData === hash, "stat " + hash);
    }

    private counter(plan: RepairPlan, fix: keyof typeof COUNTERS) {
        // Both counters need to resume one step below the completed threshold.
        const [name, seq, hash, threshold] = COUNTERS[fix];
        const quest = this.quest(name);
        const elements = completeQuest(quest);
        check(elements.every(element => element.m_currentState === "Ended"), "Counter quest not fully ended");
        check(consecutive(elementMap(quest), seq + 1), "Unexpected counter quest structure");
        const stat = this.stat(hash);
        check(numeric(stat.m_value) >= threshold, "Recorded counter below earned threshold " + threshold);
        for (const element of elements) {
            const id = element.m_saveID;
            plan.state(element, id === 0 || id === 1 || id === seq ? "Started" : "Unavailable",
                id === 1 || id === seq, id === 1 ? "Started" : "NotStarted", id === 1 ? threshold - 1 : 0);
        }
        plan.edits.push([stat, { m_value: threshold - 1 }]);
        plan.targets.push([quest, name], [stat, "stat " + hash + " -> " + (threshold - 1)]);
    }

    private replayActions(plan: RepairPlan, name: string, firstAction = 2) {
        // Preserve the earned defeat and re-expose the first follow-up action to the game.
        const quest = this.quest(name);
        const elements = completeQuest(quest);
        check(endedSilent(quest, elements), "Expected completed silent quest");
        check(deathSequence(elements), "Unexpected enemy manager sequence");
        // The first three entries are the root, sequence and death condition.
        check(elements.slice(3).some(element => element.m_saveID === firstAction), "Missing action");
        for (const [index, element] of elements.entries()) {
            const id = numeric(element.m_saveID);
            if (index < 2) plan.state(element, "Started");
            else if (id === firstAction) plan.state(element, "DataNotLoaded");
            else if (index >= 3 && id > firstAction) plan.state(element, "Unavailable");
        }
        plan.targets.push([quest, "replay " + name]);
    }

    private rearmDeath(plan: RepairPlan, name: string) {
        const quest = this.quest(name);
        const elements = completeQuest(quest);
        check(endedSilent(quest, elements) && deathSequence(elements), "Unexpected death sequence: " + name);
        for (const [index, element] of elements.entries()) {
            plan.state(element, index < 3 ? "Started" : "Unavailable",
                index === 1 || index === 2, index === 2 ? "Started" : "NotStarted");
        }
        plan.targets.push([quest, "rearm " + name]);
    }

    private resetSpawner(plan: RepairPlan, key: keyof typeof SPAWNERS) {
        const [name, id] = SPAWNERS[key];
        const scene = one(this.levels, level => level.m_sceneName === name, name);
        const entity = one(records(scene.m_entities, "scene entities"), item => item.m_objectGUID === id, "spawner " + id);
        const frames = entity.m_frames;
        const frame = Array.isArray(frames) ? frames[0] : undefined;
        check(isRecord(frame) && Array.isArray(frame.m_dataList), "Unexpected spawner frame layout");
        const data = frame.m_dataList;
        const wave = data[1];
        check(isRecord(wave) && typeof wave["@type"] === "string" && wave["@type"].endsWith("GameplayElementActionSaveData")
            && Object.hasOwn(wave, "m_data") && Object.hasOwn(wave, "m_isComplete"),
        "Unexpected spawner wave component layout");
        const spawner = Array.isArray(wave.m_data) ? wave.m_data[0] : undefined;
        check(isRecord(spawner), "Unexpected spawner wave data layout");
        check(typeof spawner["@type"] === "string" && spawner["@type"].includes("WaveSpawner"),
            "Unexpected wave spawner type");
        const activation = data[2];
        check(isRecord(activation) && typeof activation["@type"] === "string" && activation["@type"].endsWith("GPEActivationSaveData")
            && Object.hasOwn(activation, "m_isActive") && Object.hasOwn(activation, "m_isComplete"),
        "Unexpected spawner activation layout");
        const fields = {
            m_unitsData: [], m_availableSpawnIndexes: [0], m_indicesToSpawn: [0],
            m_CurrentUnitsAliveCount: 0, m_CurrentSpawnCount: 0, m_IsWaveCleared: false,
            m_CurrentSpawnIndex: 0, m_RespawnPossibleTime: 0, m_LastTimeStamp: 0,
            m_InitialDelayDone: false, m_WaitRespawnPossible: false, m_isFinished: false,
        };
        check(Object.keys(fields).every(key => Object.hasOwn(spawner, key)), "Unexpected wave spawner fields");
        const counts = [spawner.m_CurrentSpawnCount, spawner.m_MaxUnitsAlivePossible];
        check(spawner.m_IsWaveCleared === true
            && counts.every(value => value === 1 || (value instanceof SaveFloat && value.value === 1))
            && Array.isArray(spawner.m_unitsData) && spawner.m_unitsData.length === 0,
        name + " is not a recorded one-enemy victory");
        plan.edits.push([spawner, fields], [wave, { m_isComplete: false }],
            [activation, { m_isActive: true, m_isComplete: false }]);
        plan.targets.push([entity, "respawn " + name]);
    }

    private inventory() {
        return record(this.player.m_playerInventoryProgressionData, "player inventory");
    }

    private upgrades() {
        return record(this.player.m_playerUpgradeProgressionData, "player upgrades");
    }

    private potion(plan: RepairPlan) {
        // The last upgrade alone failed. Keep the three purchases and shop stock consistent.
        const upgrades = this.upgrades();
        check(numeric(upgrades.m_potionEffectUpgrades) === 3, "Potion efficiency is not already maxed");
        const inventory = this.inventory();
        const items = records(inventory.m_inventory, "inventory items");
        const mage = one(this.levels.flatMap(level => records(level.m_entities, "scene entities")),
            entity => entity.m_objectGUID === 2102073558, "Mage vendor");
        const frame = record(array(mage.m_frames, "Mage frames")[0], "Mage frame");
        const stockComponent = record(array(frame.m_dataList, "Mage data")[2], "Mage stock component");
        const vendor = record(stockComponent.m_inventoryStateInfoData, "Mage inventory");
        const stockItems = records(vendor.m_items, "Mage items");
        const owned = POTIONS.map(item => one(items, entry => entry.m_itemType === item, item));
        const stock = POTIONS.map(item => one(stockItems, entry => entry.m_itemType === item, "shop " + item));
        check(owned.every(item => numeric(item.m_itemAmount) === 1)
            && stock.every(item => numeric(item.m_itemAmount) === 0), "Unexpected potion items or stock");
        plan.edits.push([upgrades, { m_potionEffectUpgrades: 0 }]);
        for (const item of owned) plan.edits.push([item, { m_itemAmount: 0 }]);
        const refund = [["Crystal", 1950], ["CollectorToken", 1]] as const;
        for (const [name, amount] of refund) {
            const item = one(items, entry => entry.m_itemType === name, name);
            plan.edits.push([item, { m_itemAmount: addInteger(item.m_itemAmount, amount) }]);
        }
        const newItems = array(inventory.m_newItems, "new inventory items")
            .filter(name => typeof name !== "string" || !POTIONS.includes(name));
        plan.edits.push([inventory, { m_newItems: newItems }]);
        for (const item of stock) plan.edits.push([item, { m_itemAmount: 1 }]);
        plan.targets.push([upgrades, "potion efficiency 3 -> 0"],
            [inventory, "return three purchases and exact refund"], [vendor, "restore three Mage stock items"]);
    }

    private honorable(plan: RepairPlan) {
        // The tested rollback coordinates quest states, restored encounters and insignias.
        const lost = this.quest(LW);
        completeQuest(lost);
        const byId = elementMap(lost);
        check(consecutive(byId, 33) && byId.get(4)?.m_elementName === "Display UI"
            && byId.get(26)?.m_elementName === "Check death 1 Lost Warrio / success"
            && byId.get(26)?.m_currentState === "Ended", "Unexpected Lost Warriors quest layout");
        const inventory = this.inventory();
        const tags = records(inventory.m_inventory, "inventory items")
            .filter(entry => typeof entry.m_itemType === "string" && TAGS.has(entry.m_itemType));
        check(tags.length === TAGS.size && new Set(tags.map(entry => entry.m_itemType)).size === TAGS.size
            && tags.every(entry => numeric(entry.m_itemAmount) >= 1),
        "This experimental repair requires all warriors AND the general already defeated");
        for (const [id, element] of byId) {
            if (id === 0 || id === 32) plan.state(element, "Started");
            else if (id === 5) plan.state(element, "DataNotLoaded");
            else if (id > 4) plan.state(element, "Unavailable");
        }
        plan.targets.push([lost, "temporary rollback of Lost Warriors side quest"]);
        const gate = this.quest(LW_ALL);
        const steps = completeQuest(gate);
        check(consecutive(elementMap(gate), 5) && steps.at(-1)?.m_elementName === "Check death all Lost Warrios",
            "Unexpected all-warriors gate");
        for (const step of steps) {
            const id = step.m_saveID;
            plan.state(step, id === 0 || id === 4 ? "Started" : id === 1 ? "DataNotLoaded" : "Unavailable");
        }
        plan.targets.push([gate, "rearm all-warriors gate"]);
        this.replayActions(plan, LW_FOREST, 4);
        for (const name of WARRIORS) this.rearmDeath(plan, name);
        this.resetSpawner(plan, "depths");
        this.resetSpawner(plan, "tower");
        for (const tag of tags) plan.edits.push([tag, { m_itemAmount: 0 }]);
        const newItems = array(inventory.m_newItems, "new inventory items")
            .filter(name => typeof name !== "string" || !TAGS.has(name));
        plan.edits.push([inventory, { m_newItems: newItems }]);
        plan.targets.push([inventory, "temporarily clear eight insignias and general's insignia"]);
    }

    private plan(fix: FixId) {
        const plan = new RepairPlan();
        switch (fix) {
            case "air-dancer": case "shock-trooper": case "crystals": this.counter(plan, fix); break;
            case "maneater": case "parallel-universe": this.replayActions(plan, BOSSES[fix]); break;
            case "silver-claw": this.rearmDeath(plan, CRAB); this.resetSpawner(plan, "crab"); break;
            case "mixologist": this.potion(plan); break;
            case "honorable-end": this.honorable(plan); break;
            default: throw new Error("Unknown repair");
        }
        return plan;
    }

    checkRepair(fix: FixId) {
        for (const [target] of this.plan(fix).targets) this.document.uniqueTarget(target);
    }

    repair(fix: FixId) {
        const plan = this.plan(fix);
        for (const [target, fields] of plan.edits) Object.assign(target, fields);
        for (const [target, label] of plan.targets) this.document.recordChange(target, label);
    }

    progress(fix: FixId): Progress {
        if (fix === "air-dancer" || fix === "shock-trooper" || fix === "crystals") {
            const [name, , hash, threshold] = COUNTERS[fix];
            const elements = elementMap(this.quest(name));
            const root = elements.get(0);
            const condition = elements.get(1);
            return {
                kind: "counter", stat: format(this.stat(hash).m_value), target: threshold,
                quest: format(root?.m_currentState), condition: format(condition?.m_currentState),
                count: format(condition?.m_currentCount),
            };
        }
        if (fix === "mixologist") return { kind: "potion", efficiency: format(this.upgrades().m_potionEffectUpgrades) };
        const name = fix === "honorable-end" ? LW : fix === "silver-claw" ? CRAB : BOSSES[fix];
        return { kind: "quest", state: format(elementMap(this.quest(name)).get(0)?.m_currentState) };
    }

    athra() {
        return [...elementMap(this.quest(ATHRA)).values()]
            .filter(element => typeof element.m_elementName === "string" && element.m_elementName.startsWith("Focus ")
                && element.m_currentState !== "Ended")
            .map(element => String(element.m_elementName));
    }
}

function format(value: SaveValue | undefined) {
    if (value === undefined || value === null) return undefined;
    if (typeof value === "object") return String(numeric(value));
    return String(value);
}

export function diagnostic(source: string | RecoveryModel): Objective[] {
    const model = typeof source === "string" ? new RecoveryModel(source) : source;
    const objectives: Objective[] = REPAIRS.map(option => {
        let progress: Progress | undefined;
        try {
            progress = model.progress(option.id);
        } catch { /* The repair guard supplies the reason when the record is unavailable. */ }
        try {
            model.checkRepair(option.id);
            return { ...option, progress, eligible: true };
        } catch (error) {
            return { ...option, progress, eligible: false, reason: errorMessage(error) };
        }
    });
    const warrior: Objective = {
        id: "warrior-within", title: "Warrior Within", category: "Achievement",
        eligible: null,
    };
    try {
        warrior.progress = { kind: "athra", pending: model.athra() };
    } catch (error) {
        warrior.reason = errorMessage(error);
    }
    objectives.push(warrior);
    return objectives;
}

export function errorMessage(error: unknown) {
    return error instanceof Error ? error.message : String(error);
}

export function applyRepairs(text: string, fixes: readonly FixId[]) {
    check(fixes.length > 0, "Select at least one repair");
    check(new Set(fixes).size === fixes.length, "Duplicate repair");
    const model = new RecoveryModel(text);
    for (const fix of fixes) model.repair(fix);
    const updated = model.document.verifiedOutput();
    check(updated !== text, "No changes");
    return { text: updated, changes: model.document.changes };
}
