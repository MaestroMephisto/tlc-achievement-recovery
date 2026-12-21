import type { Text } from "./i18n";

export function stateText(value: string | undefined, t: Text) {
    switch (value) {
        case "Ended": return t.stateEnded;
        case "Started": return t.stateStarted;
        case "Unavailable": return t.stateUnavailable;
        default: return value ?? t.notRecorded;
    }
}

export function athraName(condition: string) {
    return condition === "Focus Anti Air" ? "Shahbaz' Spirit" : condition;
}
