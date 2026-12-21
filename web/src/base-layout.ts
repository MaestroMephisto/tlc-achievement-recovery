import layouts from "./base-layouts.json";

interface BaseLayout {
    sequence: number;
    action: string;
    tail?: number; // Last linear step that can be replayed before the story branches.
    markers?: Readonly<Record<string, string>>;
    boss?: boolean;
    visit?: boolean;
    stat?: number;
}

export function baseLayout(id: string): BaseLayout | undefined {
    return Object.hasOwn(layouts, id) ? layouts[id as keyof typeof layouts] : undefined;
}
