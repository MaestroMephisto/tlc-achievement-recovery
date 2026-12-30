import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { initialLanguage, initialNameMode, LANGUAGES, localeFor, replayReport, storeLanguage, storeNameMode } from "./i18n";
import type { Dictionary, Language, Text, TextKey } from "./i18n";
import type { ChangeEvent, KeyboardEvent } from "react";
import { REPAIRS } from "./catalog";
import { compatibleSelection, eligibleFix } from "./objective-selection";
import type { AwardStatus } from "./objective-selection";
import Icon from "./Icon";
import gameLogo from "./art/steam-logo.png?inline";
import gameIcon from "./art/steam-client.ico?inline";
import { ObjectiveCatalog } from "./ObjectiveCatalog";
import type { Analysis, Category, Comparison, FixId, Preview, SlotInfo, SnapshotSource, Trial } from "./protocol";
import { useSaveWorker } from "./worker-client";

const TABS = ["Analyze", "Compare", "Repair"] as const;
const CATEGORIES: Category[] = ["Quests", "Statistics", "Inventory", "Upgrades", "Encounters"];

type Tab = (typeof TABS)[number];
type Status = { key: TextKey; filename?: string };
type OpenArchive = { file: File; info: SlotInfo };
type Compared = {
    result: Comparison;
    before: { archive: string; snapshot: string };
    after: { archive: string; snapshot: string };
};

function saveBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function ArchivePicker({ id, label, archive, disabled, onPick, t }: {
    id: string;
    label: string;
    archive: OpenArchive | null;
    disabled: boolean;
    onPick: (file: File) => void;
    t: Text;
}) {
    const [dragging, setDragging] = useState(false);
    function choose(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) onPick(file);
    }

    return (
        <div className="file-picker">
            <label htmlFor={id} className="field-label">{label}</label>
            <div className={dragging && !disabled ? "file-control is-dragging" : "file-control"}>
                <input id={id} aria-describedby={`${id}-name`} type="file" accept=".zip,application/zip" disabled={disabled} onChange={choose}
                    onDragEnter={() => setDragging(true)} onDragLeave={() => setDragging(false)} onDrop={() => setDragging(false)} />
                <span className={`button file-button${disabled ? " is-disabled" : ""}`} aria-hidden="true"><Icon name="upload" />{archive ? t.changeZip : t.chooseZip}</span>
                <span id={`${id}-name`} className="file-name">{archive?.file.name ?? t.noZip}</span>
            </div>
            {archive && <p className="file-meta">{archive.info.slot} <span aria-hidden="true">·</span> {archive.info.snapshots.length} {archive.info.snapshots.length === 1 ? t.oneSnapshot : t.manySnapshots}</p>}
        </div>
    );
}

function SnapshotPicker({ id, label, archive, snapshot, disabled, onChange, t }: {
    id: string;
    label: string;
    archive: OpenArchive | null;
    snapshot: string;
    disabled: boolean;
    onChange: (snapshot: string) => void;
    t: Text;
}) {
    return (
        <div className="snapshot-picker">
            <label className="field-label" htmlFor={id}>{label}</label>
            <select id={id} disabled={disabled || !archive} value={snapshot} onChange={(event) => onChange(event.target.value)}>
                <option value="">{archive ? `${t.active} · ${archive.info.active}` : t.activeSnapshot}</option>
                {archive?.info.snapshots.filter((entry) => entry !== archive.info.active).map((entry) => (
                    <option key={entry} value={entry}>{entry}</option>
                ))}
            </select>
        </div>
    );
}

function TechnicalDetails({ title, children }: { title: string; children: ReactNode }) {
    return <details className="technical"><summary>{title}</summary><div lang="en">{children}</div></details>;
}

function TrialReport({ trial, t }: { trial: Trial; t: Text }) {
    const [outcome, setOutcome] = useState("");
    function download() {
        const report = { objectiveId: trial.objectiveId, method: trial.method, outcome };
        saveBlob(new Blob([JSON.stringify(report, null, 2), "\n"], { type: "application/json" }),
            "tlc-" + trial.objectiveId + "-" + trial.method + ".json");
    }
    return (
        <div className="trial-report">
            <label className="field-label">{t.trialResult}
                <select data-outcome="" value={outcome} onChange={event => setOutcome(event.target.value)}>
                    <option value="">{t.accountUnknown}</option>
                    <option value="unlocked">{t.accountUnlocked}</option>
                    <option value="locked">{t.accountLocked}</option>
                    <option value="load-failed">{t.trialLoadFailed}</option>
                </select>
            </label>
            <p className="muted">{t.trialPrivacy}</p>
            <button data-report="" className="button" disabled={!outcome} onClick={download}>{t.trialExport}</button>
        </div>
    );
}

function trialSteps({ objectiveId, method }: Trial, { text: t, trialActions }: Dictionary) {
    if (method === "replay" || method === "sequence" || method.startsWith("dlc")) return t.trialLoad;
    if (method === "surge") return t.trialSurge;
    return (trialActions as Readonly<Record<string, string>>)[objectiveId] ?? t.trialRepeat;
}

function InGamePlan({ fixes, trial, dictionary, install }: {
    fixes: FixId[]; trial?: Trial; dictionary: Dictionary; install: boolean;
}) {
    const { text: t, repairs } = dictionary;
    return (
        <section className="in-game-plan" aria-labelledby="in-game-heading">
            <h4 id="in-game-heading">{install ? t.testHeading : t.inGameHeading}</h4>
            {install ? <ol className="restore-steps"><li>{t.install}</li><li>{t.loadTest}</li></ol> : <p>{t.afterLoad}</p>}
            <ul className="action-list">
                {trial && <li>
                    <span className="tag">{replayReport(trial, dictionary) ? t.reportedReplay : t.coverageExperimental}</span>
                    <strong>{dictionary.titleFor(trial.objectiveId)}</strong>
                    <p>{trialSteps(trial, dictionary)}</p>
                </li>}
                {REPAIRS.filter(({ id }) => fixes.includes(id)).map(({ id, title }) => (
                    <li key={id}>
                        <span className="tag">{t[repairs[id].kind]}</span>
                        <strong>{dictionary.titleFor(id, title)}</strong>
                        <p>{repairs[id].steps}</p>
                    </li>
                ))}
            </ul>
            {install && <ol className="restore-steps" start={3}><li>{t.restore}</li></ol>}
        </section>
    );
}

function ComparisonResults({ compared, t }: { compared: Compared; t: Text }) {
    const [category, setCategory] = useState<Category | "All">("All");
    const { changes, warnings } = compared.result;
    const groups = CATEGORIES.map((name) => ({ name, changes: changes.filter((change) => change.category === name) }));
    const shown = groups.filter((group) => category === "All" || group.name === category);
    const shownCount = shown.reduce((count, group) => count + group.changes.length, 0);

    function exportComparison() {
        const report = { changes, warnings };
        saveBlob(new Blob([JSON.stringify(report, null, 2), "\n"], { type: "application/json" }), "tlc-snapshot-comparison.json");
    }

    return (
        <section className="results" aria-labelledby="comparison-results">
            <div className="result-heading compare-heading">
                <div>
                    <h3 id="comparison-results">{t.differences}</h3>
                    <p className="muted">{(changes.length === 1 ? t.oneChange : t.manyChanges).replace("{count}", String(changes.length))}</p>
                </div>
                <button className="button" onClick={exportComparison}>{t.export}</button>
            </div>
            <dl className="comparison-sources">
                <div><dt>{t.before}</dt><dd>{compared.before.archive} / {compared.before.snapshot}</dd></div>
                <div><dt>{t.after}</dt><dd>{compared.after.archive} / {compared.after.snapshot}</dd></div>
            </dl>
            {warnings.length > 0 && <ul className="notice warning" lang="en">{warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>}
            <div className="category-filter">
                <label className="field-label" htmlFor="compare-category">{t.filter}</label>
                <select id="compare-category" value={category} onChange={(event) => setCategory(event.target.value as Category | "All")}>
                    <option value="All">{t.all} ({changes.length})</option>
                    {groups.map((group) => <option key={group.name} value={group.name}>{t[group.name]} ({group.changes.length})</option>)}
                </select>
            </div>
            {shownCount === 0 && <p className="empty-message">{changes.length === 0 ? t.noDifferences : t.noCategoryDifferences}</p>}
            {shown.filter((group) => group.changes.length > 0).map((group) => (
                <section key={group.name} className="change-group" aria-label={t[group.name]}>
                    <h4>{t[group.name]}</h4>
                    {group.changes.map((change, index) => (
                        <div className="change" key={`${change.key}-${change.field}-${index}`}>
                            <div><strong lang="en">{change.label}</strong><span className="muted">{change.field}</span></div>
                            <div className="change-before"><span>{t.before}</span>{change.before ?? t.absent}</div>
                            <div className="change-after"><span>{t.after}</span>{change.after ?? t.absent}</div>
                        </div>
                    ))}
                </section>
            ))}
            <details className="technical">
                <summary>{t.details}</summary>
                {shownCount === 0 ? <p className="muted">{t.noFields}</p> : (
                    <div className="table-scroll" tabIndex={0} role="region" aria-label={t.comparisonTable}>
                        <table>
                            <thead><tr><th>{t.category}</th><th>{t.recordKey}</th><th>{t.field}</th><th>{t.before}</th><th>{t.after}</th></tr></thead>
                            <tbody>{shown.flatMap((group) => group.changes.map(change => {
                                // Split the path only for display. Exports keep full paths in key and field.
                                const split = change.field.lastIndexOf(".");
                                return <tr key={change.key}>
                                    <td>{t[group.name]}</td>
                                    <td><code>{change.field.slice(0, split)}</code></td>
                                    <td>{change.field.slice(split + 1)}</td>
                                    <td>{change.before ?? t.absent}</td><td>{change.after ?? t.absent}</td>
                                </tr>;
                            }))}</tbody>
                        </table>
                    </div>
                )}
            </details>
        </section>
    );
}

export function App() {
    const request = useSaveWorker();
    const [language, setLanguage] = useState(initialLanguage);
    const [nameMode, setNameMode] = useState(initialNameMode);
    const dictionary = localeFor(language, nameMode);
    const { text: t, repairs } = dictionary;
    useEffect(() => {
        document.documentElement.lang = language;
        document.title = `TLC · ${t.title}`;
    }, [language, t.title]);
    const [tab, setTab] = useState<Tab>("Analyze");
    const [archive, setArchive] = useState<OpenArchive | null>(null);
    const [otherArchive, setOtherArchive] = useState<OpenArchive | null>(null);
    const [analyzeSnapshot, setAnalyzeSnapshot] = useState("");
    const [analysis, setAnalysis] = useState<Analysis | null>(null);
    const [awards, setAwards] = useState<Partial<Record<string, AwardStatus>>>({});
    const [compareMode, setCompareMode] = useState<"same" | "two">("same");
    const [beforeSnapshot, setBeforeSnapshot] = useState("");
    const [afterSnapshot, setAfterSnapshot] = useState("");
    const [compared, setCompared] = useState<Compared | null>(null);
    const [fixes, setFixes] = useState<FixId[]>([]);
    const [trial, setTrial] = useState<Trial>();
    const [trialConfirmed, setTrialConfirmed] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [advancedConfirmed, setAdvancedConfirmed] = useState(false);
    const [preview, setPreview] = useState<Preview | null>(null);
    const [busy, setBusy] = useState<TextKey | "">("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState<Status | null>(null);

    const afterArchive = compareMode === "two" ? otherArchive : archive;
    const advancedSelected = fixes.includes("honorable-end");
    const mayPreview = !!archive && confirmed && (trial
        ? trialConfirmed && fixes.length === 0 && awards[trial.objectiveId] === "locked"
            && !!analysis && analysis.snapshot === analysis.active
            && analysis.trials.some(item => item.objectiveId === trial.objectiveId && item.method === trial.method)
        : fixes.length > 0 && fixes.every(id => eligibleFix(id, awards[id] ?? "unknown", analysis) === id)
            && (!advancedSelected || (fixes.length === 1 && advancedConfirmed)));

    async function perform(label: TextKey, operation: () => Promise<void>) {
        setBusy(label);
        setError("");
        setMessage(null);
        try {
            await operation();
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : String(failure));
        } finally {
            setBusy("");
        }
    }

    function clearPreview() {
        setConfirmed(false);
        setAdvancedConfirmed(false);
        setTrialConfirmed(false);
        setPreview(null);
        setMessage(null);
        setError("");
    }

    function openArchive(file: File, other = false) {
        setCompared(null);
        setAfterSnapshot("");
        if (other) {
            setOtherArchive(null);
        } else {
            setArchive(null);
            setBeforeSnapshot("");
            setAnalyzeSnapshot("");
            setAnalysis(null);
            setAwards({});
            setFixes([]);
            setTrial(undefined);
            clearPreview();
            setTab("Analyze");
        }

        void perform("reading", async () => {
            const info = await request("list", { file });
            if (other) {
                setOtherArchive({ file, info });
                setMessage({ key: "opened", filename: file.name });
                return;
            }
            setArchive({ file, info });
            setBusy("analyzing");
            setAnalysis(await request("analyze", { file }));
            setMessage({ key: "analysisDone" });
        });
    }

    function analyze(snapshot: string) {
        if (!archive) return;
        void perform("analyzing", async () => {
            setAnalysis(await request("analyze", { file: archive.file, snapshot: snapshot || undefined }));
            setMessage({ key: "analysisDone" });
        });
    }

    function compare() {
        if (!archive || !afterArchive) return;
        setCompared(null);
        const left: SnapshotSource = { file: archive.file, snapshot: beforeSnapshot || undefined };
        const right: SnapshotSource = { file: afterArchive.file, snapshot: afterSnapshot || undefined };
        void perform("comparing", async () => {
            const result = await request("compare", { left, right });
            setCompared({
                result,
                before: { archive: archive.file.name, snapshot: beforeSnapshot || archive.info.active },
                after: { archive: afterArchive.file.name, snapshot: afterSnapshot || afterArchive.info.active },
            });
            setMessage({ key: "comparisonDone" });
        });
    }

    function declareAward(id: string, status: AwardStatus) {
        if (busy) return;
        setAwards((current) => ({ ...current, [id]: status }));
        if (status !== "locked" && trial?.objectiveId === id) {
            setTrial(undefined);
            clearPreview();
        }
        if (status !== "locked" && fixes.some(fix => fix === id)) {
            setFixes((current) => current.filter(fix => fix !== id));
            clearPreview();
        }
    }

    function chooseTrial(next?: Trial) {
        if (busy || fixes.length || (next && (awards[next.objectiveId] !== "locked"
            || analysis?.snapshot !== analysis?.active || !analysis?.trials.includes(next)))) return;
        setTrial(next);
        clearPreview();
    }

    function toggleFix(id: FixId, checked: boolean) {
        if (busy || trial || (checked && (!eligibleFix(id, awards[id] ?? "unknown", analysis) || !compatibleSelection(fixes, id)))) {
            return;
        }
        setFixes((current) => checked ? Array.from(new Set([...current, id])) : current.filter(value => value !== id));
        clearPreview();
        setError("");
        setMessage(null);
    }

    function prepare(download: boolean) {
        if (busy || !archive || !mayPreview || (download && !preview)) return;
        const input = { file: archive.file, fixes, confirmed, advancedConfirmed, trial, trialConfirmed };
        void perform(download ? "preparing" : "checking", async () => {
            if (download) {
                const result = await request("repair", input);
                saveBlob(result.archive, result.filename);
                setMessage({ key: "downloadStarted", filename: result.filename });
            } else {
                setPreview(await request("preview", input));
                setMessage({ key: "previewReady" });
            }
        });
    }

    function chooseTab(next: Tab) {
        setTab(next);
        setError("");
        setMessage(null);
    }

    function showTab(next: Tab) {
        if (busy) return;
        chooseTab(next);
        document.getElementById(`tab-${next}`)?.focus();
    }

    function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        const last = TABS.length - 1;
        const positions: Record<string, number> = { ArrowLeft: index === 0 ? last : index - 1, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last };
        const target = positions[event.key];
        if (target === undefined || busy) return;
        event.preventDefault();
        const next = TABS[target];
        chooseTab(next);
        document.getElementById(`tab-${next}`)?.focus();
    }

    const [firstWord, ...rest] = t.title.split(" ");
    return (
        <>
            <a className="skip-link" href="#workspace">{t.skip}</a>
            <header className="site-header">
                <div className="page-width header-inner">
                    <div className="wordmark">
                        <img src={gameIcon} width="32" height="32" alt="" />
                        <span>TLC <b>Recovery</b></span>
                    </div>
                    <div className="header-controls">
                        <span className="local-indicator"><Icon name="local" />{t.local}</span>
                        <a className="guide-link" href={`https://github.com/MaestroMephisto/tlc-achievement-recovery/blob/main/guides/${LANGUAGES[language].guide}`}
                            target="_blank" rel="noopener noreferrer" aria-label={t.languageGuide} title={t.languageGuide}>
                            <Icon name="book" /><span>{t.languageGuide}</span>
                        </a>
                        <div className="language-control">
                            <Icon name="language" />
                            <select className="language-select" aria-label={t.language} value={language} onChange={(event) => {
                                const next = event.target.value as Language;
                                setLanguage(next);
                                storeLanguage(next);
                            }}>
                                {(Object.keys(LANGUAGES) as Language[]).map((code) => (
                                    <option key={code} value={code} lang={code}>{LANGUAGES[code].name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            </header>

            <main>
                <section className="hero" aria-labelledby="app-title">
                    <div className="page-width hero-text">
                        <img className="game-title" src={gameLogo} width="640" height="360" alt="Prince of Persia: The Lost Crown" />
                        <h1 id="app-title">{firstWord} <span>{rest.join(" ")}</span></h1>
                        <p>{t.tagline}</p>
                    </div>
                </section>

                <div className="page-width workspace" id="workspace">
                    <section className="source-section" aria-labelledby="source-heading">
                        <div>
                            <h2 id="source-heading"><Icon name="folder" />{t.open}</h2>
                            <p>{t.backup}</p>
                        </div>
                        <ArchivePicker id="source-zip" label={t.saveZip} archive={archive} disabled={!!busy} onPick={openArchive} t={t} />
                    </section>

                    <div className="tab-bar" role="tablist" aria-label={t.tools}>
                        {TABS.map((item, index) => (
                            <button key={item} type="button" role="tab" id={`tab-${item}`} aria-controls={`panel-${item}`} aria-selected={tab === item}
                                aria-disabled={!!busy} tabIndex={tab === item ? 0 : -1} onClick={() => !busy && chooseTab(item)} onKeyDown={(event) => navigateTabs(event, index)}>
                                <Icon name={item} />{t[item]}
                            </button>
                        ))}
                    </div>

                    <div className="workspace-body">
                        <div className="status" role="status">{busy ? t[busy] : message ? t[message.key].replace("{filename}", () => message.filename ?? "") : ""}</div>
                        {error && <div className="notice error" role="alert"><p>{t.operationFailed}</p><p lang="en">{error}</p></div>}

                        <section role="tabpanel" id="panel-Analyze" tabIndex={0} aria-labelledby="tab-Analyze" hidden={tab !== "Analyze"}>
                            <h2>{t.analyzeHeading}</h2>
                            <p className="panel-description">{t.analyzeHelp}</p>
                            <div className="control-row">
                                <SnapshotPicker id="analyze-snapshot" label={t.snapshot} archive={archive} snapshot={analyzeSnapshot} t={t} disabled={!!busy} onChange={(value) => {
                                    setAnalyzeSnapshot(value);
                                    setAnalysis(null);
                                    setFixes([]);
                                    setTrial(undefined);
                                    clearPreview();
                                    setError("");
                                    setMessage(null);
                                }} />
                                <button className="button primary" disabled={!archive || !!busy} onClick={() => analyze(analyzeSnapshot)}>{t.analyzeButton}</button>
                            </div>
                            {analysis && <ObjectiveCatalog analysis={analysis} dictionary={dictionary}
                                nameMode={nameMode} onNameMode={mode => { setNameMode(mode); storeNameMode(mode); }} awards={awards}
                                fixes={fixes} trial={trial} onTrial={chooseTrial} busy={!!busy} onAward={declareAward} onFix={toggleFix}
                                onReview={() => showTab("Repair")} />}
                        </section>

                        <section role="tabpanel" id="panel-Compare" tabIndex={0} aria-labelledby="tab-Compare" hidden={tab !== "Compare"}>
                            <h2>{t.compareHeading}</h2>
                            <p className="panel-description">{t.compareHelp}</p>
                            <div className="mode-switch" role="group" aria-label={t.compareSource}>
                                {(["same", "two"] as const).map((mode) => (
                                    <button key={mode} type="button" aria-pressed={mode === compareMode} disabled={!!busy} onClick={() => {
                                        if (compareMode === mode) return;
                                        setCompareMode(mode);
                                        setAfterSnapshot("");
                                        setCompared(null);
                                        setError("");
                                        setMessage(null);
                                    }}>{mode === "same" ? t.sameZip : t.twoZips}</button>
                                ))}
                            </div>
                            {compareMode === "two" && <ArchivePicker id="other-zip" label={t.otherZip} archive={otherArchive} disabled={!!busy} onPick={(file) => openArchive(file, true)} t={t} />}
                            <div className="control-row comparison-controls">
                                <SnapshotPicker id="before-snapshot" label={t.beforeSnapshot} archive={archive} snapshot={beforeSnapshot} t={t} disabled={!!busy} onChange={(value) => {
                                    setBeforeSnapshot(value);
                                    setCompared(null);
                                    setError("");
                                    setMessage(null);
                                }} />
                                <SnapshotPicker id="after-snapshot" label={t.afterSnapshot} archive={afterArchive} snapshot={afterSnapshot} t={t} disabled={!!busy} onChange={(value) => {
                                    setAfterSnapshot(value);
                                    setCompared(null);
                                    setError("");
                                    setMessage(null);
                                }} />
                                <button className="button primary" disabled={!archive || !afterArchive || !!busy} onClick={compare}>{t.compareButton}</button>
                            </div>
                            {compared && <ComparisonResults compared={compared} t={t} />}
                        </section>

                        <section role="tabpanel" id="panel-Repair" tabIndex={0} aria-labelledby="tab-Repair" hidden={tab !== "Repair"}>
                            <h2>{t.repairHeading}</h2>
                            <p className="panel-description">{t.repairHelp}</p>
                            <details className="technical other-objectives">
                                <summary>{t.otherObjectives}</summary>
                                <p>{t.otherScope}</p>
                                <ol className="restore-steps">
                                    <li>{t.otherPlatform}</li>
                                    <li>{t.otherReplay}</li>
                                    <li>{t.otherCompare}</li>
                                </ol>
                                <a href={`https://github.com/MaestroMephisto/tlc-achievement-recovery/blob/main/${LANGUAGES[language].investigation}`}>
                                    {t.otherGuide}
                                </a>
                            </details>
                            <button className="button" disabled={!archive || !!busy} onClick={() => showTab("Analyze")}>
                                {t.returnToObjectives}
                            </button>
                            {analysis && (trial || fixes.length > 0) && (
                                <>
                                    <p className="snapshot-name">{analysis.slot} / {analysis.active} · {t.active}</p>
                                    <h3>{t.reviewSelection}</h3>
                                    <ul className="repair-changes">
                                        {trial && <li><strong>{dictionary.titleFor(trial.objectiveId)}</strong>
                                            {" · "}{dictionary.methods[trial.method]}</li>}
                                        {REPAIRS.filter(repair => fixes.includes(repair.id)).map(repair => (
                                            <li key={repair.id}><strong>{dictionary.titleFor(repair.id, repair.title)}</strong> · {repairs[repair.id].summary}</li>
                                        ))}
                                    </ul>
                                    {advancedSelected && <div className="advanced">
                                        <p>{t.advancedHelp}</p>
                                        <label className="checkbox-row advanced-confirmation">
                                            <input type="checkbox" checked={advancedConfirmed} disabled={!!busy} onChange={(event) => {
                                                setAdvancedConfirmed(event.target.checked);
                                                setPreview(null);
                                                setError("");
                                                setMessage(null);
                                            }} />
                                            <span>{t.confirmAdvanced}</span>
                                        </label>
                                    </div>}
                                    {trial && <div className="advanced">
                                        <p>{replayReport(trial, dictionary) ?? t.trialUnconfirmed} {t.trialRisk}</p>
                                        <label className="checkbox-row trial-confirmation">
                                            <input type="checkbox" checked={trialConfirmed} disabled={!!busy} onChange={event => {
                                                setTrialConfirmed(event.target.checked);
                                                setPreview(null);
                                                setMessage(null);
                                                setError("");
                                            }} />
                                            <span>{t.trialConfirm}</span>
                                        </label>
                                    </div>}
                                    {!preview && <InGamePlan fixes={fixes} trial={trial} dictionary={dictionary} install={false} />}
                                    <label className="checkbox-row earned-confirmation">
                                        <input type="checkbox" checked={confirmed} disabled={!!busy} onChange={(event) => {
                                            setConfirmed(event.target.checked);
                                            setPreview(null);
                                            setError("");
                                            setMessage(null);
                                        }} />
                                        <span>{t.confirmEarned}</span>
                                    </label>
                                    <button className="button primary" disabled={!mayPreview || !!busy} onClick={() => prepare(false)}>{t.preview}</button>
                                </>
                            )}

                            {preview && <section className="results" aria-labelledby="repair-preview">
                                <h3 id="repair-preview">{t.previewHeading}</h3>
                                <InGamePlan fixes={fixes} trial={trial} dictionary={dictionary} install />
                                <TechnicalDetails title={t.details}>
                                    <ul className="repair-changes">{preview.changes.map((change, index) => <li key={index}>{change}</li>)}</ul>
                                </TechnicalDetails>
                                <button className="button primary" disabled={!!busy} onClick={() => prepare(true)}>{t.download}</button>
                                {trial && <TrialReport trial={trial} t={t} />}
                            </section>}
                        </section>
                    </div>
                </div>
            </main>
            <footer className="page-width footer">
                <span>{t.community} · <a href="https://github.com/MaestroMephisto/tlc-achievement-recovery">© 2026 MaestroMephisto</a></span>
                <span>Prince of Persia: The Lost Crown · <a href="https://store.steampowered.com/app/2751000/" target="_blank" rel="noopener noreferrer">© Ubisoft</a></span>
                <span className="privacy"><Icon name="lock" />{t.private}</span>
                {import.meta.env.VISIT_ENDPOINT && <a className="visit-notice" target="_blank" rel="noopener noreferrer"
                    href="https://www.goatcounter.com/help/privacy">{t.visits} · GoatCounter</a>}
            </footer>
        </>
    );
}
