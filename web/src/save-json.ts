export class SaveFloat {
    constructor(readonly value: number, readonly token: string) {}
}

export type SaveValue = string | number | bigint | boolean | null | SaveFloat | SaveValue[] | SaveObject;
export interface SaveObject { [key: string]: SaveValue }
interface JsonNode {
    start: number;
    end: number;
    value: SaveValue;
    children?: Map<string, JsonNode> | JsonNode[];
}
interface Patch { node: JsonNode; replacement: string; label: string }

export function check(condition: unknown, message: string): asserts condition {
    if (!condition) throw new Error(message);
}

function scalar(value: SaveValue): string {
    if (typeof value === "bigint") return value.toString();
    if (value instanceof SaveFloat) return value.token;
    return JSON.stringify(value);
}

export function serialize(value: SaveValue): string {
    if (Array.isArray(value)) return "[" + value.map(serialize).join(",") + "]";
    if (value !== null && typeof value === "object" && !(value instanceof SaveFloat)) {
        return "{" + Object.entries(value)
            .map(([key, item]) => JSON.stringify(key) + ":" + serialize(item)).join(",") + "}";
    }
    return scalar(value);
}

export class SaveDocument {
    private offset = 0;
    private readonly nodes = new WeakMap<object, JsonNode>();
    private readonly patches = new Map<JsonNode, Patch>();
    private readonly space = /[ \t\r\n]*/y;
    // oxlint-disable-next-line no-control-regex -- JSON forbids literal control characters in strings.
    private readonly stringBoundary = /["\\\u0000-\u001f]/g;
    private readonly number = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
    readonly data: SaveValue;

    constructor(private readonly text: string) {
        this.data = this.parse(0).value;
        this.skipSpace();
        check(this.offset === text.length, "Unexpected data after save JSON");
    }

    private match(pattern: RegExp): string | undefined {
        pattern.lastIndex = this.offset;
        const result = pattern.exec(this.text);
        if (result) this.offset = pattern.lastIndex;
        return result?.[0];
    }

    private skipSpace() {
        this.match(this.space);
    }

    private take(character: string) {
        this.skipSpace();
        if (this.text[this.offset] !== character) return false;
        this.offset++;
        return true;
    }

    private readString(): string {
        check(this.text[this.offset] === '"', "Invalid JSON string");
        const start = this.offset++;
        // Scan special characters without a quantified string pattern that can exhaust the regex stack.
        for (;;) {
            this.stringBoundary.lastIndex = this.offset;
            const boundary = this.stringBoundary.exec(this.text);
            check(boundary, "Invalid JSON string");
            this.offset = this.stringBoundary.lastIndex;
            if (boundary[0] === '"') break;
            check(boundary[0] === "\\", "Invalid JSON string");
            this.offset++;
        }
        let value: string;
        try {
            value = JSON.parse(this.text.slice(start, this.offset)) as string;
        } catch {
            throw new Error("Invalid JSON string");
        }
        check(value.isWellFormed(), "Invalid Unicode in save JSON");
        return value;
    }

    private parse(depth: number): JsonNode {
        check(depth <= 128, "Save JSON is nested too deeply");
        this.skipSpace();
        const start = this.offset;
        const next = this.text[start];
        let value: SaveValue;
        let children: JsonNode["children"];
        if (next === "{") {
            children = new Map();
            value = Object.create(null) as SaveObject;
            this.offset++;
            if (!this.take("}")) {
                do {
                    this.skipSpace();
                    const key = this.readString();
                    check(!children.has(key), "Duplicate JSON object key");
                    check(this.take(":"), "Expected a JSON property value");
                    const child = this.parse(depth + 1);
                    children.set(key, child);
                    value[key] = child.value;
                } while (this.take(","));
                check(this.take("}"), "Unclosed JSON object");
            }
        } else if (next === "[") {
            children = [];
            value = [];
            this.offset++;
            if (!this.take("]")) {
                do {
                    const child = this.parse(depth + 1);
                    children.push(child);
                    value.push(child.value);
                } while (this.take(","));
                check(this.take("]"), "Unclosed JSON array");
            }
        } else if (next === '"') {
            value = this.readString();
        } else {
            const literal = ["true", "false", "null"].find(word => this.text.startsWith(word, start));
            if (literal) {
                this.offset += literal.length;
                value = literal === "null" ? null : literal === "true";
            } else {
                const token = this.match(this.number);
                check(token !== undefined, "Invalid JSON value");
                const number = Number(token);
                if (/[.eE]/.test(token)) {
                    check(Number.isFinite(number), "Non-finite number in save JSON");
                    value = new SaveFloat(number, token);
                } else {
                    value = Number.isSafeInteger(number) ? number : BigInt(token);
                }
            }
        }
        const node = { start, end: this.offset, value, children };
        if (children) this.nodes.set(value as object, node);
        return node;
    }

    private render(node: JsonNode, value: SaveValue): string {
        const original = () => this.text.slice(node.start, node.end);
        if (Array.isArray(node.children) && Array.isArray(value)) {
            if (value.length !== node.children.length) {
                return this.renderResizedArray(node, node.children, value);
            }
            return this.renderChildren(node, node.children.map((child, i) => [child, value[i]]));
        }
        if (node.children instanceof Map && value === node.value && isRecord(value)) {
            const original = node.children;
            check([...original.keys()].every(key => Object.hasOwn(value, key)),
                "Unsupported removal of a JSON field");
            const additions = Object.keys(value).filter(key => !original.has(key));
            const children: [JsonNode, SaveValue][] = [...original].map(([key, child]) => [child, value[key]]);
            const suffix = additions.map(key => JSON.stringify(key) + ":" + serialize(value[key])).join(",");
            return this.renderChildren(node, children, suffix);
        }
        return Object.is(node.value, value) ? original() : serialize(value);
    }

    // Equal values may have different JSON spellings. Consume their original
    // positions in order to retain each occurrence's spelling and spacing.
    private renderResizedArray(node: JsonNode, children: JsonNode[], items: SaveValue[]) {
        const originals = new Map<SaveValue, { positions: number[]; next: number }>();
        for (const [index, child] of children.entries()) {
            const group = originals.get(child.value);
            if (group) group.positions.push(index);
            else originals.set(child.value, { positions: [index], next: 0 });
        }
        const separatorAt = (index: number) => this.text.slice(children[index].end, children[index + 1].start);
        const defaultSeparator = children.length > 1 ? separatorAt(0) : ",";
        const parts = [this.text.slice(node.start, children[0]?.start ?? node.end - 1)];
        let previousPosition: number | undefined;
        for (const [index, item] of items.entries()) {
            if (index) {
                parts.push(previousPosition !== undefined && previousPosition + 1 < children.length
                    ? separatorAt(previousPosition) : defaultSeparator);
            }
            const group = originals.get(item);
            const position = group && group.positions[group.next++];
            parts.push(position === undefined ? serialize(item) : this.render(children[position], item));
            previousPosition = position;
        }
        parts.push(this.text.slice(children.at(-1)?.end ?? node.end - 1, node.end));
        return parts.join("");
    }

    private renderChildren(node: JsonNode, children: [JsonNode, SaveValue][], suffix = "") {
        if (suffix && children.length === 0) {
            return this.text.slice(node.start, node.end - 1) + suffix + this.text[node.end - 1];
        }
        const parts: string[] = [];
        let cursor = node.start;
        for (const [child, value] of children) {
            parts.push(this.text.slice(cursor, child.start), this.render(child, value));
            cursor = child.end;
        }
        if (suffix) {
            parts.push(",", suffix);
        }
        parts.push(this.text.slice(cursor, node.end));
        return parts.join("");
    }

    uniqueTarget(record: SaveObject) {
        const node = this.nodes.get(record);
        check(node, "Target record is absent from save JSON");
        const original = this.text.slice(node.start, node.end);
        const first = this.text.indexOf(original);
        check(first === node.start && this.text.indexOf(original, first + 1) === -1,
            "Cannot locate a unique target record");
        return { node, original };
    }

    recordChange(record: SaveObject, label: string) {
        const { node, original } = this.uniqueTarget(record);
        const replacement = this.render(node, record);
        check(replacement !== (this.patches.get(node)?.replacement ?? original), "No changes for repair record");
        this.patches.set(node, { node, replacement, label });
    }

    get changes() {
        return [...this.patches.values()].map(({ label }) => label);
    }

    output() {
        const parts: string[] = [];
        let cursor = 0;
        const ordered = [...this.patches.values()].sort((a, b) => a.node.start - b.node.start);
        for (const { node, replacement } of ordered) {
            check(cursor <= node.start, "Overlapping target records");
            parts.push(this.text.slice(cursor, node.start), replacement);
            cursor = node.end;
        }
        parts.push(this.text.slice(cursor));
        return parts.join("");
    }

    /** Returns output() only after reparsing it and matching it with the edited data model. */
    verifiedOutput() {
        const updated = this.output();
        check(serialize(new SaveDocument(updated).data) === serialize(this.data),
            "Repaired JSON does not match the intended changes");
        return updated;
    }
}

export function isRecord(value: SaveValue | undefined): value is SaveObject {
    return value !== undefined && value !== null && typeof value === "object"
        && !Array.isArray(value) && !(value instanceof SaveFloat);
}

export function record(value: SaveValue | undefined, label: string): SaveObject {
    check(isRecord(value), "Expected " + label);
    return value;
}

export function array(value: SaveValue | undefined, label: string): SaveValue[] {
    check(Array.isArray(value), "Expected " + label);
    return value;
}

export function records(value: SaveValue | undefined, label: string): SaveObject[] {
    return array(value, label).filter(item => item !== null).map(item => record(item, label + " record"));
}

export function numeric(value: SaveValue | undefined): number | bigint {
    if (value instanceof SaveFloat) return value.value;
    check(typeof value === "number" || typeof value === "bigint", "Expected a numeric save value");
    return value;
}

export function addInteger(value: SaveValue | undefined, amount: number): number | bigint | SaveFloat {
    const before = numeric(value);
    if (typeof before === "bigint") return before + BigInt(amount);
    if (value instanceof SaveFloat) {
        const next = before + amount;
        check(Number.isFinite(next), "Save number out of range");
        const magnitude = Math.abs(next);
        let token = String(next);
        if (magnitude >= 1e16 || (magnitude > 0 && magnitude < 1e-4)) {
            const [coefficient, exponent] = next.toExponential().split("e");
            const power = Number(exponent);
            token = coefficient + "e" + (power < 0 ? "-" : "+") + String(Math.abs(power)).padStart(2, "0");
        } else if (Number.isInteger(next)) {
            token = Object.is(next, -0) ? "-0.0" : next.toFixed(1);
        }
        return new SaveFloat(next, token);
    }
    if (!Number.isSafeInteger(before + amount)) return BigInt(before) + BigInt(amount);
    return before + amount;
}
