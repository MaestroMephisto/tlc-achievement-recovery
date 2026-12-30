import { useState } from "react";
import Icon from "./Icon";
import { REPAIRS } from "./catalog";
import { LANGUAGES, replayReport } from "./i18n";
import type { Dictionary, NameMode, Text, TextKey } from "./i18n";
import { athraName, stateText } from "./labels";
import { CATALOG, combinedResult, OBJECTIVE_CATEGORIES } from "./objectives";
import type { CatalogObjective, Coverage, EvidenceOutcome, NextStep, ObjectiveCategory } from "./objectives";
import { compatibleSelection, eligibleFix, saveProgress } from "./objective-selection";
import type { AwardStatus, SaveProgress } from "./objective-selection";
import type { Observation, ObservedStep, UnknownReason } from "./observations";
import type { Analysis, FixId, Objective, Trial } from "./protocol";
import { candidateProgress, suggestRecovery } from "./recovery-suggestions";

const CATEGORY_KEYS: Record<ObjectiveCategory, TextKey> = {
    "steam-base": "catalogSteam", "steam-dlc": "catalogDlc", "ubisoft-core": "catalogCore",
};
const COVERAGE_KEYS: Record<Coverage, TextKey> = {
    supported: "coverageSupported", experimental: "coverageExperimental", unknown: "coverageUnknown",
};
const PROGRESS_KEYS: Record<SaveProgress, TextKey> = {
    complete: "saveStateComplete", incomplete: "saveStateIncomplete", unknown: "saveStateUnknown",
};
const AWARD_KEYS: Record<AwardStatus, TextKey> = {
    unknown: "accountUnknown", locked: "accountLocked", unlocked: "accountUnlocked",
};
const NEXT_KEYS: Record<NextStep, TextKey> = {
    "see-card": "nextSeeCard", "verify-in-game": "nextVerify", "isolated-kill": "nextKill",
    "no-mapping": "nextNoMapping", "insufficient-evidence": "nextInsufficient",
    "dlc-observe": "nextDlcObserve", "dlc-memory": "nextDlcMemory",
};
const UNKNOWN_KEYS: Record<Exclude<UnknownReason, "no-mapping">, TextKey> = {
    unreadable: "observeUnreadable", "missing-quest": "observeMissingQuest", "missing-step": "observeMissingStep",
    "ambiguous-quest": "observeAmbiguous", "ambiguous-step": "observeAmbiguous",
};
const OUTCOME_KEYS: Record<EvidenceOutcome, TextKey> = {
    succeeded: "outcomeSucceeded", failed: "outcomeFailed", "not-tested-in-game": "outcomeNotTested",
};
const HISTORY_KEYS = {
    succeeded: "historySucceeded", failed: "historyFailed", mixed: "historyMixed", "structural-only": "historyStructural",
} as const;

function stepLabel({ id, role, name }: ObservedStep, t: Text) {
    if (role === "named") return athraName(name ?? id);
    const key = role === "condition" ? "stepCondition" : role === "action" ? "stepAction" : "stepConversation";
    return `${t[key]} ${id}`;
}

function ObservationView({ observation, t }: { observation: Observation; t: Text }) {
    if (observation.status === "unknown") {
        // An unmapped objective is already explained by its next step.
        return observation.reason === "no-mapping" ? null : <p>{t[UNKNOWN_KEYS[observation.reason]]}</p>;
    }
    return (
        <>
            <p>{t.observedRecords}</p>
            <ul>{observation.steps.map((step) => <li key={step.id}>{stepLabel(step, t)}: {stateText(step.state, t)}</li>)}</ul>
        </>
    );
}

const SUGGESTION_KEYS = {
    play: "suggestionPlay", replay: "suggestionReplay", boss: "suggestionBoss", counter: "suggestionCounter",
} as const;

function RecoverySuggestion({ observation, t, hasTrials }: { observation?: Observation; t: Text; hasTrials: boolean }) {
    const suggestion = suggestRecovery(observation);
    if (!suggestion) return hasTrials ? null : <p>{t.suggestionUnavailable}</p>;
    const detail = t[SUGGESTION_KEYS[suggestion.method]];
    const description = suggestion.method === "counter" ? detail.replace("{hash}", String(suggestion.stat))
        .replace("{value}", suggestion.value).replace("{target}", String(suggestion.restartAt)) : detail;
    return (
        <div className="notice" data-suggestion={suggestion.method}>
            <p><strong>{t.suggestionHeading}</strong></p>
            <p>{description}</p>
            {suggestion.method === "counter" && <p>{observation?.objectiveId === "deadly-trap"
                ? t.suggestionSpike : t.suggestionOre}</p>}
            <ul>{suggestion.targets.map(step => (
                <li key={step.id}>
                    {stepLabel(step, t)} · {stateText(step.state, t)}{step.name && <> · <code>{step.name}</code></>}
                </li>
            ))}</ul>
        </div>
    );
}

function progressText({ id, progress }: Objective, t: Text) {
    if (!progress) return id === "warrior-within" ? t.athraUnavailable : t.progressMissing;

    switch (progress.kind) {
        case "counter":
            return [
                `${t.progressStat} ${progress.stat ?? t.notRecorded}/${progress.target}`,
                `${t.progressQuest} ${stateText(progress.quest, t)}`,
                `${t.progressCondition} ${stateText(progress.condition, t)}`,
                `${t.progressConditionCount} ${progress.count ?? t.notRecorded}`,
            ].join(" · ");
        case "potion": return `${t.progressPotion} ${progress.efficiency ?? t.notRecorded}/3`;
        case "quest": return `${t.progressQuest} ${stateText(progress.state, t)}`;
        case "athra":
            if (progress.pending.length === 0) return t.athraNone;
            return `${t.athraMissing} · ${progress.pending.map(athraName).join(", ")}`;
    }
}

interface Selection {
    analysis: Analysis;
    awards: Partial<Record<string, AwardStatus>>;
    fixes: FixId[];
    trial?: Trial;
    onTrial: (trial?: Trial) => void;
    onReview: () => void;
    busy: boolean;
    onAward: (id: string, value: AwardStatus) => void;
    onFix: (id: FixId, checked: boolean) => void;
}

function Entry({ objective, dictionary, selection }: {
    objective: CatalogObjective;
    dictionary: Dictionary;
    selection: Selection;
}) {
    const { text: t, repairs } = dictionary;
    const { analysis, awards, fixes, trial, busy, onAward, onFix, onTrial } = selection;
    const title = dictionary.titleFor(objective.id, objective.title);
    const status = awards[objective.id] ?? "unknown";
    const observation = analysis.observations.find(item => item.objectiveId === objective.id);
    const known = analysis.objectives.find(item => item.id === objective.id);
    const progress = saveProgress(known, observation);
    const candidate = objective.coverage === "experimental" ? candidateProgress(observation) : undefined;
    const progressLabel = candidate ? t[candidate.state === "complete" ? "candidateComplete" : "candidateOpen"]
        : t[PROGRESS_KEYS[progress]];
    const requirement = objective.category === "ubisoft-core"
        ? (dictionary.coreRequirements as Readonly<Record<string, string>>)[objective.id] : undefined;
    const option = REPAIRS.find(repair => repair.id === objective.repairId);
    const fix = eligibleFix(objective.id, status, analysis);
    const history = combinedResult(objective.id);
    const showSuggestion = objective.category === "steam-base" && objective.coverage === "experimental" && status === "locked" && analysis.snapshot === analysis.active;
    const available = analysis.trials.filter(item => item.objectiveId === objective.id);
    const trials = status === "locked" ? available : [];
    const replay = available.find(item => item.method === "replay");
    const report = replay && replayReport(replay, dictionary);
    const selected = trial?.objectiveId === objective.id;
    return (
        <li className="objective" data-objective={objective.id}>
            <div className="objective-heading">
                <h5>{title}</h5>
                <span className={`tag coverage-${objective.coverage}`}>
                    <Icon name={objective.coverage} />{report ? t.reportedReplay : t[COVERAGE_KEYS[objective.coverage]]}
                </span>
            </div>
            {requirement && <p>{requirement}</p>}
            <p><strong>{t.saveStateLabel}</strong> · {progressLabel}</p>
            {known && <p className="objective-evidence">{progressText(known, t)}</p>}
            {observation && !(observation.status === "unknown" && observation.reason === "no-mapping")
                && known?.id !== "warrior-within" && (
                <details className="technical">
                    <summary>{t.details}</summary>
                    <ObservationView observation={observation} t={t} />
                </details>
            )}
            <label className="objective-platform">
                <span className="field-label">{t.accountState}</span>
                <select aria-label={`${t.accountState} · ${title}`}
                    value={status} disabled={busy} onChange={event => onAward(objective.id, event.target.value as AwardStatus)}>
                    {(Object.keys(AWARD_KEYS) as AwardStatus[]).map(value => (
                        <option key={value} value={value}>{t[AWARD_KEYS[value]]}</option>
                    ))}
                </select>
            </label>
            {option ? (
                <>
                    <p>{known?.eligible ? repairs[option.id].steps : repairs[option.id].prerequisite}</p>
                    {known?.reason && <details className="technical">
                        <summary>{t.details}</summary><p lang="en">{known.reason}</p>
                    </details>}
                    <label className="checkbox-row objective-choice">
                        <input type="checkbox" checked={fixes.includes(option.id)}
                            aria-label={`${t.catalogSelect} · ${title}`}
                            disabled={busy || !!trial || !fix || !compatibleSelection(fixes, option.id)}
                            onChange={event => onFix(option.id, event.target.checked)} />
                        <span>{t.catalogSelect}</span>
                    </label>
                    {known?.eligible && analysis.snapshot === analysis.active && status === "unknown" && <p>{t.accountNeeded}</p>}
                    {fix && (trial || !compatibleSelection(fixes, fix)) && <p>{t.clearOther}</p>}
                </>
            ) : objective.id === "warrior-within" ? <p>{repairs["warrior-within"].steps}</p>
                : objective.category === "steam-dlc" && trials.length ? null
                : showSuggestion ? <RecoverySuggestion observation={observation} t={t} hasTrials={!!trials.length} />
                    : <p>{report ?? t[NEXT_KEYS[objective.nextStep]]}</p>}
            {trials.length > 0 && (
                <fieldset className="trial-options">
                    <legend>{t.trialChoice}</legend>
                    {objective.category === "steam-dlc" && <p>{objective.id === "the-dead-die-twice" ? t.dlcGeneral : t.dlcRisk}</p>}
                    {objective.id === "cyras-last-hope" && <p>{t.trialCyra}</p>}
                    {fixes.length > 0 && <p>{t.clearOther}</p>}
                    {trials.map(item => (
                        <label className="checkbox-row" key={item.method}>
                            <input type="radio" name="trial" data-trial={item.method}
                                checked={selected && trial.method === item.method} disabled={busy || fixes.length > 0}
                                onChange={() => onTrial(item)} />
                            <span>{dictionary.methods[item.method]}
                                {item.method === "replay" && report && <><br /><strong>{report}</strong></>}
                            </span>
                        </label>
                    ))}
                    {selected && <>
                        <button className="button primary" disabled={busy} onClick={selection.onReview}>{t.Repair}</button>
                        {" "}<button className="button" disabled={busy} onClick={() => onTrial()}>{t.clearTrial}</button>
                    </>}
                </fieldset>
            )}
            {status === "locked" && analysis.snapshot === analysis.active && objective.category === "steam-base"
                && !option && !trials.length && <p className="objective-evidence">{t.trialUnavailable}</p>}
            {status === "locked" && analysis.snapshot === analysis.active && objective.category === "steam-dlc"
                && !trials.length && <p className="objective-evidence">
                    {!objective.profile || objective.id === "broken-mask" ? t.dlcObserve : t.dlcNoTest}
                </p>}
            {history !== "none" && (
                <details className="technical">
                    <summary>{t[HISTORY_KEYS[history]]}</summary>
                    <ul>
                        {CATALOG.evidence.filter(entry => entry.objectiveId === objective.id).map(entry => (
                            <li key={entry.id}>{t[OUTCOME_KEYS[entry.outcome]]}: <span lang="en">{entry.observation}</span></li>
                        ))}
                    </ul>
                </details>
            )}
        </li>
    );
}

export function ObjectiveCatalog({ dictionary, nameMode, onNameMode, ...selection }: Selection & {
    nameMode: NameMode;
    onNameMode: (mode: NameMode) => void;
    dictionary: Dictionary;
}) {
    const { text: t } = dictionary;
    const { analysis, busy, fixes, trial } = selection;
    const count = fixes.length + Number(!!trial);
    const [filter, setFilter] = useState<ObjectiveCategory | "all">("steam-base");
    const groups = OBJECTIVE_CATEGORIES.map(category => ({
        category, objectives: CATALOG.objectives.filter(objective => objective.category === category),
    }));
    const counts = Object.fromEntries(groups.map(({ category, objectives }) => [category, String(objectives.length)]));
    const active = analysis.snapshot === analysis.active;
    return (
        <section className="results catalog" aria-labelledby="analysis-results">
            <div className="result-heading">
                <h3 id="analysis-results">{t.recordedProgress}</h3>
                <p className="snapshot-name">{analysis.slot} / {analysis.snapshot}{active ? ` · ${t.active}` : ""}</p>
            </div>
            <p className="muted">{t.catalogScope.replace("{steam}", counts["steam-base"])
                .replace("{dlc}", counts["steam-dlc"]).replace("{core}", counts["ubisoft-core"])}</p>
            <p className="muted">{t.catalogHelp}</p>
            {active && (filter === "steam-base" || filter === "all") && <p className="muted">{t.trialHelp}</p>}
            {!active && <p className="notice warning">{t.catalogHistorical}</p>}
            <div className="catalog-controls">
                <div>
                    <label htmlFor="objective-category" className="field-label">{t.catalogFilter}</label>
                    <select id="objective-category" value={filter} disabled={busy}
                        onChange={event => setFilter(event.target.value as ObjectiveCategory | "all")}>
                        {OBJECTIVE_CATEGORIES.map(category => (
                            <option key={category} value={category}>{t[CATEGORY_KEYS[category]]}</option>
                        ))}
                        <option value="all">{t.catalogAll}</option>
                    </select>
                </div>
                {dictionary.language !== "en" && filter !== "ubisoft-core" && <div>
                    <label htmlFor="achievement-names" className="field-label">{t.achievementNames}</label>
                    <select id="achievement-names" value={nameMode} aria-describedby="names-help"
                        onChange={event => onNameMode(event.target.value as NameMode)}>
                        <option value="local">{LANGUAGES[dictionary.language].name}</option>
                        <option value="en">{t.englishNames}</option>
                        <option value="both">{t.bothNames}</option>
                    </select>
                </div>}
                <button className="button primary" disabled={!active || !count || busy} onClick={selection.onReview}>
                    {t.catalogContinue} ({count})
                </button>
            </div>
            {dictionary.language !== "en" && filter !== "ubisoft-core" &&
                <p id="names-help" className="muted">{t.namesHelp}</p>}
            {trial && <p className="catalog-selection">
                <strong>{dictionary.titleFor(trial.objectiveId)}</strong> · {dictionary.methods[trial.method]}
                {" "}<button className="button" disabled={busy} onClick={() => selection.onTrial()}>{t.clearTrial}</button>
            </p>}
            {fixes.length > 0 && <p className="catalog-selection">
                <strong>{t.catalogSelected}</strong> · {REPAIRS.filter(repair => fixes.includes(repair.id)).map(repair => dictionary.titleFor(repair.id, repair.title)).join(", ")}
            </p>}
            {groups.filter(({ category }) => filter === "all" || category === filter).map(({ category, objectives }) => (
                <section key={category} aria-label={t[CATEGORY_KEYS[category]]}>
                    <h4>{t[CATEGORY_KEYS[category]]}</h4>
                    {category === "ubisoft-core" && <p className="muted">{t.catalogCoreHelp}</p>}
                    {category === "steam-dlc" && <p className="muted">{t.catalogDlcHelp}</p>}
                    <ul className="objective-list">
                        {objectives.map(objective => (
                            <Entry key={objective.id} objective={objective} dictionary={dictionary} selection={selection} />
                        ))}
                    </ul>
                </section>
            ))}
        </section>
    );
}
