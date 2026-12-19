export type FixId =
    | "air-dancer" | "shock-trooper" | "crystals" | "maneater"
    | "parallel-universe" | "silver-claw" | "mixologist" | "honorable-end";

export type Category = "Quests" | "Statistics" | "Inventory" | "Upgrades" | "Encounters";
export type AwardCategory = "Achievement" | "Ubisoft Core";

export interface SnapshotSource {
    file: File;
    snapshot?: string;
}

export interface SlotInfo {
    slot: string;
    active: string;
    snapshots: string[];
}

export interface Objective {
    id: FixId | "warrior-within";
    title: string;
    category: AwardCategory;
    evidence: string;
    eligible: boolean | null;
    reason?: string;
    action: string;
}

export interface Analysis {
    slot: string;
    snapshot: string;
    active: string;
    objectives: Objective[];
}

export interface Change {
    category: Category;
    key: string;
    label: string;
    field: string;
    before: string | null;
    after: string | null;
}

export interface Comparison {
    changes: Change[];
    warnings: string[];
}

export interface RepairOption {
    id: FixId;
    title: string;
    category: AwardCategory;
    summary: string;
    action: string;
    advanced?: boolean;
}

interface RepairInput {
    file: File;
    fixes: FixId[];
    confirmed: boolean;
    advancedConfirmed: boolean;
}

export interface Preview {
    changes: string[];
    actions: string[];
}

export interface Requests {
    list: { file: File };
    analyze: SnapshotSource;
    compare: { left: SnapshotSource; right: SnapshotSource };
    preview: RepairInput;
    repair: RepairInput;
}

export interface Results {
    list: SlotInfo;
    analyze: Analysis;
    compare: Comparison;
    preview: Preview;
    repair: Preview & { archive: Blob; filename: string };
}

export type WorkerRequest = {
    [K in keyof Requests]: { id: number; kind: K; input: Requests[K] };
}[keyof Requests];

export type WorkerResponse =
    | { id: number; ok: true; result: Results[keyof Results] }
    | { id: number; ok: false; error: string };
