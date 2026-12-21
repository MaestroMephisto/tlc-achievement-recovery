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
export type Dictionary = Locale & { titleFor: (id: string, fallback?: string) => string };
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

export function localeFor(language: Language): Dictionary {
    const steam: Record<string, Record<Language, string>> = titles;
    return {
        ...locales[language],
        titleFor: (id, fallback = id) => Object.hasOwn(steam, id) ? steam[id][language] : fallback,
    };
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
