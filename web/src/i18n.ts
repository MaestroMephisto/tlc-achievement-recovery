import type { Trial } from "./protocol";
import titles from "./steam-titles.json";
import en from "./locales/en";
import it from "./locales/it";
import fr from "./locales/fr";
import de from "./locales/de";
import es from "./locales/es";

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };
type Locale = Widen<typeof en> & {
    repairs: { [K in keyof typeof en.repairs]: { kind: typeof en.repairs[K]["kind"] } };
};
const locales = { en, it, fr, de, es } satisfies Record<string, Locale>;

export type Language = keyof typeof locales;
export type Text = Locale["text"];
export type TextKey = keyof Text;
export type NameMode = "local" | "en" | "both";
export type Dictionary = Locale & { language: Language; titleFor: (id: string, fallback?: string) => string };
export type ObjectiveId = keyof Locale["repairs"];

export const LANGUAGES = {
    en: { name: "English", guide: "Guide_EN.md", investigation: "docs/INVESTIGATING_OTHER_OBJECTIVES.md" },
    it: { name: "Italiano", guide: "Guida_IT.md", investigation: "guides/Guida_IT.md#altri-obiettivi-bloccati" },
    fr: { name: "Français", guide: "Guide_FR.md", investigation: "docs/INVESTIGATING_OTHER_OBJECTIVES.md" },
    de: { name: "Deutsch", guide: "Guide_DE.md", investigation: "docs/INVESTIGATING_OTHER_OBJECTIVES.md" },
    es: { name: "Español", guide: "Guide_ES.md", investigation: "docs/INVESTIGATING_OTHER_OBJECTIVES.md" },
} satisfies Record<Language, { name: string; guide: string; investigation: string }>;

const LANGUAGE_KEY = "tlc-recovery-language";

function supported(value: string): value is Language {
    return Object.hasOwn(locales, value);
}

const NAMES_KEY = "tlc-recovery-title-mode";

export function initialNameMode(): NameMode {
    try {
        const mode = localStorage.getItem(NAMES_KEY);
        if (mode === "en" || mode === "both") return mode;
    } catch { /* Continue without storage. */ }
    return "local";
}

export function storeNameMode(mode: NameMode) {
    try { localStorage.setItem(NAMES_KEY, mode); } catch { /* Continue without storage. */ }
}

export function localeFor(language: Language, mode: NameMode = "local"): Dictionary {
    const steam: Record<string, Record<Language, string>> = titles;
    return {
        ...locales[language],
        language,
        titleFor(id, fallback = id) {
            if (!Object.hasOwn(steam, id)) return fallback;
            const local = steam[id][language];
            const english = steam[id].en;
            if (mode === "en") return english;
            return mode === "both" && local !== english ? local + " (" + english + ")" : local;
        },
    };
}

export function replayReport({ objectiveId, method }: Trial, dictionary: Dictionary): string | undefined {
    const reports: Readonly<Record<string, string>> = dictionary.replayReports;
    return method === "replay" && Object.hasOwn(reports, objectiveId) ? reports[objectiveId] : undefined;
}

export function initialLanguage(): Language {
    try {
        const saved = localStorage.getItem(LANGUAGE_KEY);
        if (saved && supported(saved)) return saved;
    } catch { /* The browser may block storage. */ }
    for (const preference of navigator.languages) {
        const base = preference.toLowerCase().split("-")[0];
        if (supported(base)) return base;
    }
    return "en";
}

export function storeLanguage(language: Language) {
    try { localStorage.setItem(LANGUAGE_KEY, language); } catch { /* Continue without storage. */ }
}
