import { useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { REPAIRS } from "./catalog";
import type { Analysis, Category, Comparison, FixId, Preview, SlotInfo, SnapshotSource } from "./protocol";
import { useSaveWorker } from "./worker-client";

const TABS = ["Analyze", "Compare", "Repair"] as const;
const CATEGORIES: Category[] = ["Quests", "Statistics", "Inventory", "Upgrades", "Encounters"];

type Tab = (typeof TABS)[number];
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

function ArchivePicker({ id, label, archive, disabled, onPick }: {
    id: string;
    label: string;
    archive: OpenArchive | null;
    disabled: boolean;
    onPick: (file: File) => void;
}) {
    function choose(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) onPick(file);
    }

    return (
        <div className="file-picker">
            <label htmlFor={id} className="field-label">{label}</label>
            <div className="file-control">
                <input id={id} aria-describedby={`${id}-name`} type="file" accept=".zip,application/zip" disabled={disabled} onChange={choose} />
                <span className={`button file-button${disabled ? " is-disabled" : ""}`} aria-hidden="true">{archive ? "Change ZIP" : "Choose ZIP"}</span>
                <span id={`${id}-name`} className="file-name">{archive?.file.name ?? "No ZIP selected"}</span>
            </div>
            {archive && <p className="file-meta">{archive.info.slot} <span aria-hidden="true">·</span> {archive.info.snapshots.length} {archive.info.snapshots.length === 1 ? "snapshot" : "snapshots"}</p>}
        </div>
    );
}

function SnapshotPicker({ id, label, archive, snapshot, disabled, onChange }: {
    id: string;
    label: string;
    archive: OpenArchive | null;
    snapshot: string;
    disabled: boolean;
    onChange: (snapshot: string) => void;
}) {
    return (
        <div className="snapshot-picker">
            <label className="field-label" htmlFor={id}>{label}</label>
            <select id={id} disabled={disabled || !archive} value={snapshot} onChange={(event) => onChange(event.target.value)}>
                <option value="">{archive ? `Active · ${archive.info.active}` : "Active snapshot"}</option>
                {archive?.info.snapshots.filter((entry) => entry !== archive.info.active).map((entry) => (
                    <option key={entry} value={entry}>{entry}</option>
                ))}
            </select>
        </div>
    );
}

function AnalysisResults({ analysis }: { analysis: Analysis }) {
    return (
        <section className="results" aria-labelledby="analysis-results">
            <div className="result-heading">
                <h3 id="analysis-results">Recorded progress</h3>
                <p className="snapshot-name">{analysis.slot} / {analysis.snapshot}{analysis.snapshot === analysis.active ? " · Active" : ""}</p>
            </div>
            <p className="muted">Check the actual achievement or challenge in Steam or Ubisoft Connect.</p>
            <div className="objective-list">
                {analysis.objectives.map((objective) => (
                    <article className="objective" key={objective.id}>
                        <div className="objective-heading">
                            <h4>{objective.title}</h4>
                            <span className={objective.eligible === true ? "tag tag-ready" : "tag"}>
                                {objective.eligible === true ? "Eligible" : objective.eligible === false ? "Ineligible" : "In-game action"}
                            </span>
                        </div>
                        <p className="objective-category">{objective.category}</p>
                        <p className="objective-evidence">{objective.evidence}</p>
                        {objective.reason && <p className="muted">{objective.reason}</p>}
                        {objective.action && <p>{objective.action}</p>}
                    </article>
                ))}
            </div>
        </section>
    );
}

function ComparisonResults({ compared }: { compared: Compared }) {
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
                    <h3 id="comparison-results">Snapshot differences</h3>
                    <p className="muted">{changes.length} {changes.length === 1 ? "change" : "changes"} in compared save records</p>
                </div>
                <button className="button" onClick={exportComparison}>Export full comparison</button>
            </div>
            <dl className="comparison-sources">
                <div><dt>Before</dt><dd>{compared.before.archive} / {compared.before.snapshot}</dd></div>
                <div><dt>After</dt><dd>{compared.after.archive} / {compared.after.snapshot}</dd></div>
            </dl>
            {warnings.length > 0 && <ul className="notice warning">{warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>}
            <div className="category-filter">
                <label className="field-label" htmlFor="compare-category">Filter by category</label>
                <select id="compare-category" value={category} onChange={(event) => setCategory(event.target.value as Category | "All")}>
                    <option value="All">All categories ({changes.length})</option>
                    {groups.map((group) => <option key={group.name} value={group.name}>{group.name} ({group.changes.length})</option>)}
                </select>
            </div>
            {shownCount === 0 && <p className="empty-message">{changes.length === 0 ? "No differences in the compared records." : "No differences in this category."}</p>}
            {shown.filter((group) => group.changes.length > 0).map((group) => (
                <section key={group.name} className="change-group" aria-label={group.name}>
                    <h4>{group.name}</h4>
                    {group.changes.map((change, index) => (
                        <div className="change" key={`${change.key}-${change.field}-${index}`}>
                            <div><strong>{change.label}</strong><span className="muted">{change.field}</span></div>
                            <div className="change-before"><span>Before</span>{change.before ?? "Absent"}</div>
                            <div className="change-after"><span>After</span>{change.after ?? "Absent"}</div>
                        </div>
                    ))}
                </section>
            ))}
            <details className="technical">
                <summary>Technical details</summary>
                {shownCount === 0 ? <p className="muted">No changed fields to display.</p> : (
                    <div className="table-scroll" tabIndex={0} role="region" aria-label="Technical comparison table">
                        <table>
                            <thead><tr><th>Category</th><th>Record key</th><th>Field</th><th>Before</th><th>After</th></tr></thead>
                            <tbody>{shown.flatMap((group) => group.changes.map((change, index) => (
                                <tr key={`${group.name}-${index}`}><td>{group.name}</td><td><code>{change.key}</code></td><td>{change.field}</td><td>{change.before ?? "Absent"}</td><td>{change.after ?? "Absent"}</td></tr>
                            )))}</tbody>
                        </table>
                    </div>
                )}
            </details>
        </section>
    );
}

export function App() {
    const request = useSaveWorker();
    const [tab, setTab] = useState<Tab>("Analyze");
    const [archive, setArchive] = useState<OpenArchive | null>(null);
    const [otherArchive, setOtherArchive] = useState<OpenArchive | null>(null);
    const [analyzeSnapshot, setAnalyzeSnapshot] = useState("");
    const [analysis, setAnalysis] = useState<Analysis | null>(null);
    const [activeAnalysis, setActiveAnalysis] = useState<Analysis | null>(null);
    const [compareMode, setCompareMode] = useState<"same" | "two">("same");
    const [beforeSnapshot, setBeforeSnapshot] = useState("");
    const [afterSnapshot, setAfterSnapshot] = useState("");
    const [compared, setCompared] = useState<Compared | null>(null);
    const [fixes, setFixes] = useState<FixId[]>([]);
    const [confirmed, setConfirmed] = useState(false);
    const [advancedConfirmed, setAdvancedConfirmed] = useState(false);
    const [preview, setPreview] = useState<Preview | null>(null);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const afterArchive = compareMode === "two" ? otherArchive : archive;
    const advancedSelected = fixes.includes("honorable-end");
    const mayPreview = !!archive && fixes.length > 0 && confirmed && (!advancedSelected || advancedConfirmed);

    async function perform(label: string, operation: () => Promise<void>) {
        setBusy(label);
        setError("");
        setMessage("");
        try {
            await operation();
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : String(failure));
        } finally {
            setBusy("");
        }
    }

    function clearRepair() {
        setFixes([]);
        setConfirmed(false);
        setAdvancedConfirmed(false);
        setPreview(null);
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
            setActiveAnalysis(null);
            clearRepair();
        }

        void perform("Reading ZIP…", async () => {
            const info = await request("list", { file });
            if (other) setOtherArchive({ file, info });
            else setArchive({ file, info });
            setMessage(`Opened ${file.name}.`);
        });
    }

    function analyze(snapshot: string, showAnalysis: boolean) {
        if (!archive) return;
        void perform("Analyzing save…", async () => {
            const result = await request("analyze", { file: archive.file, snapshot: snapshot || undefined });
            if (showAnalysis) setAnalysis(result);
            if (result.snapshot === result.active) setActiveAnalysis(result);
            setMessage("Analysis complete.");
        });
    }

    function compare() {
        if (!archive || !afterArchive) return;
        setCompared(null);
        const left: SnapshotSource = { file: archive.file, snapshot: beforeSnapshot || undefined };
        const right: SnapshotSource = { file: afterArchive.file, snapshot: afterSnapshot || undefined };
        void perform("Comparing snapshots…", async () => {
            const result = await request("compare", { left, right });
            setCompared({
                result,
                before: { archive: archive.file.name, snapshot: beforeSnapshot || archive.info.active },
                after: { archive: afterArchive.file.name, snapshot: afterSnapshot || afterArchive.info.active },
            });
            setMessage(`Comparison complete. ${result.changes.length} ${result.changes.length === 1 ? "change" : "changes"} found.`);
        });
    }

    function toggleFix(id: FixId, checked: boolean) {
        setFixes((current) => checked ? [...current, id] : current.filter((value) => value !== id));
        setConfirmed(false);
        setAdvancedConfirmed(false);
        setPreview(null);
        setError("");
        setMessage("");
    }

    function prepare(download: boolean) {
        if (!archive || !mayPreview || (download && !preview)) return;
        const input = { file: archive.file, fixes, confirmed, advancedConfirmed };
        void perform(download ? "Preparing test ZIP…" : "Checking repair…", async () => {
            if (download) {
                const result = await request("repair", input);
                saveBlob(result.archive, result.filename);
                setMessage(`Download started for ${result.filename}.`);
            } else {
                setPreview(await request("preview", input));
                setMessage("Repair preview ready.");
            }
        });
    }

    function chooseTab(next: Tab) {
        setTab(next);
        setError("");
        setMessage("");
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

    return (
        <>
            <a className="skip-link" href="#workspace">Skip to workspace</a>
            <header className="site-header">
                <div className="page-width header-inner">
                    <div className="wordmark"><span className="brand-mark" aria-hidden="true" />TLC Recovery</div>
                    <span className="local-indicator"><span aria-hidden="true" />Local processing</span>
                </div>
            </header>

            <main className="page-width">
                <section className="hero" aria-labelledby="app-title">
                    <div className="hero-text">
                        <p className="game-title">Prince of Persia <span aria-hidden="true">/</span> The Lost Crown</p>
                        <h1 id="app-title">Achievement <span>Recovery</span></h1>
                        <p>Inspect a PC save, compare snapshots, or prepare a temporary test copy for an objective you’ve already earned.</p>
                    </div>
                    <div className="hero-art" aria-hidden="true"><i /><i /><i /><i /><span /></div>
                </section>

                <div className="workspace" id="workspace">
                    <section className="source-section" aria-labelledby="source-heading">
                        <div>
                            <h2 id="source-heading">Open a save archive</h2>
                            <p>Quit the game and back up your <strong>Saves</strong> folder. ZIP one complete slot, including <code>lastSavedFolder.txt</code> and the snapshot folders.</p>
                        </div>
                        <ArchivePicker id="source-zip" label="Save ZIP" archive={archive} disabled={!!busy} onPick={openArchive} />
                    </section>

                    <div className="tab-bar" role="tablist" aria-label="Save tools">
                        {TABS.map((item, index) => (
                            <button key={item} type="button" role="tab" id={`tab-${item}`} aria-controls={`panel-${item}`} aria-selected={tab === item}
                                aria-disabled={!!busy} tabIndex={tab === item ? 0 : -1} onClick={() => !busy && chooseTab(item)} onKeyDown={(event) => navigateTabs(event, index)}>
                                {item}
                            </button>
                        ))}
                    </div>

                    <div className="workspace-body">
                        <div className="status" role="status">{busy || message}</div>
                        {error && <p className="notice error" role="alert">{error}</p>}

                        <section role="tabpanel" id="panel-Analyze" tabIndex={0} aria-labelledby="tab-Analyze" hidden={tab !== "Analyze"}>
                            <h2>Analyze save progress</h2>
                            <p className="panel-description">See the objective progress recorded in a snapshot and check which repairs are available.</p>
                            <div className="control-row">
                                <SnapshotPicker id="analyze-snapshot" label="Snapshot" archive={archive} snapshot={analyzeSnapshot} disabled={!!busy} onChange={(value) => {
                                    setAnalyzeSnapshot(value);
                                    setAnalysis(null);
                                    setError("");
                                    setMessage("");
                                }} />
                                <button className="button primary" disabled={!archive || !!busy} onClick={() => analyze(analyzeSnapshot, true)}>Analyze save</button>
                            </div>
                            {analysis && <AnalysisResults analysis={analysis} />}
                        </section>

                        <section role="tabpanel" id="panel-Compare" tabIndex={0} aria-labelledby="tab-Compare" hidden={tab !== "Compare"}>
                            <h2>Compare save snapshots</h2>
                            <p className="panel-description">Look for changes between snapshots of one slot or across two archives.</p>
                            <div className="mode-switch" role="group" aria-label="Comparison source">
                                {(["same", "two"] as const).map((mode) => (
                                    <button key={mode} type="button" aria-pressed={mode === compareMode} disabled={!!busy} onClick={() => {
                                        if (compareMode === mode) return;
                                        setCompareMode(mode);
                                        setAfterSnapshot("");
                                        setCompared(null);
                                        setError("");
                                        setMessage("");
                                    }}>{mode === "same" ? "Same ZIP" : "Two ZIPs"}</button>
                                ))}
                            </div>
                            {compareMode === "two" && <ArchivePicker id="other-zip" label="Other save ZIP" archive={otherArchive} disabled={!!busy} onPick={(file) => openArchive(file, true)} />}
                            <div className="control-row comparison-controls">
                                <SnapshotPicker id="before-snapshot" label="Before snapshot" archive={archive} snapshot={beforeSnapshot} disabled={!!busy} onChange={(value) => {
                                    setBeforeSnapshot(value);
                                    setCompared(null);
                                    setError("");
                                    setMessage("");
                                }} />
                                <SnapshotPicker id="after-snapshot" label="After snapshot" archive={afterArchive} snapshot={afterSnapshot} disabled={!!busy} onChange={(value) => {
                                    setAfterSnapshot(value);
                                    setCompared(null);
                                    setError("");
                                    setMessage("");
                                }} />
                                <button className="button primary" disabled={!archive || !afterArchive || !!busy} onClick={compare}>Compare snapshots</button>
                            </div>
                            {compared && <ComparisonResults compared={compared} />}
                        </section>

                        <section role="tabpanel" id="panel-Repair" tabIndex={0} aria-labelledby="tab-Repair" hidden={tab !== "Repair"}>
                            <h2>Prepare a test ZIP</h2>
                            <p className="panel-description">This experimental recovery works from the active snapshot. Select only objectives you already earned and still need to recover.</p>
                            {!activeAnalysis ? (
                                <button className="button primary" disabled={!archive || !!busy} onClick={() => analyze("", false)}>Analyze active save</button>
                            ) : (
                                <>
                                    <p className="snapshot-name">{activeAnalysis.slot} / {activeAnalysis.active} · Active</p>
                                    <fieldset className="repair-options">
                                        <legend>Available repairs</legend>
                                        {REPAIRS.filter((repair) => !repair.advanced).map((repair) => {
                                            const objective = activeAnalysis.objectives.find((item) => item.id === repair.id);
                                            const eligible = objective?.eligible === true;
                                            return (
                                                <div key={repair.id} className="repair-option">
                                                    <label className="checkbox-row">
                                                        <input type="checkbox" checked={fixes.includes(repair.id)} disabled={!eligible || advancedSelected || !!busy} onChange={(event) => toggleFix(repair.id, event.target.checked)} />
                                                        <span><strong>{repair.title}</strong><span className="award-type">{repair.category}</span></span>
                                                    </label>
                                                    <p>{eligible ? repair.summary : objective?.reason ?? "The active snapshot does not meet the prerequisites."}</p>
                                                </div>
                                            );
                                        })}
                                    </fieldset>
                                    {REPAIRS.filter((repair) => repair.advanced).map((repair) => {
                                        const objective = activeAnalysis.objectives.find((item) => item.id === repair.id);
                                        return (
                                            <details className="advanced" key={repair.id}>
                                                <summary>Advanced repair · {repair.title}</summary>
                                                <p>This separate test rolls the Lost Warriors quest back and clears the nine recorded insignias from the test copy. Use the copy only to verify this achievement, then restore your backup.</p>
                                                <label className="checkbox-row">
                                                    <input type="checkbox" checked={advancedSelected} disabled={objective?.eligible !== true || (fixes.length > 0 && !advancedSelected) || !!busy} onChange={(event) => toggleFix(repair.id, event.target.checked)} />
                                                    <strong>{repair.title}</strong>
                                                </label>
                                                {objective?.eligible !== true && <p className="muted">{objective?.reason ?? "The active snapshot does not meet the prerequisites."}</p>}
                                                {fixes.length > 0 && !advancedSelected && <p className="muted">Clear the other repairs to select this one.</p>}
                                                {advancedSelected && <label className="checkbox-row advanced-confirmation">
                                                    <input type="checkbox" checked={advancedConfirmed} disabled={!!busy} onChange={(event) => {
                                                        setAdvancedConfirmed(event.target.checked);
                                                        setPreview(null);
                                                        setError("");
                                                        setMessage("");
                                                    }} />
                                                    <span>I understand the quest rollback and insignia removal are for this disposable test only.</span>
                                                </label>}
                                            </details>
                                        );
                                    })}

                                    <label className="checkbox-row earned-confirmation">
                                        <input type="checkbox" checked={confirmed} disabled={fixes.length === 0 || !!busy} onChange={(event) => {
                                            setConfirmed(event.target.checked);
                                            setPreview(null);
                                            setError("");
                                            setMessage("");
                                        }} />
                                        <span>I already earned the selected objectives and have an untouched backup of my Saves folder.</span>
                                    </label>
                                    <button className="button primary" disabled={!mayPreview || !!busy} onClick={() => prepare(false)}>Preview repair</button>
                                </>
                            )}

                            {preview && <section className="results" aria-labelledby="repair-preview">
                                <h3 id="repair-preview">Repair preview</h3>
                                <ul className="repair-changes">{preview.changes.map((change, index) => <li key={index}>{change}</li>)}</ul>
                                <h4>Test in-game and restore your backup</h4>
                                <ol className="restore-steps">
                                    <li>Close the game. Extract the test ZIP separately and swap its complete slot folder into your Saves directory. Keep the test copy out of cloud saves.</li>
                                    <li>Load the test slot and follow the steps for the selected repairs.
                                        <ul>{preview.actions.map((action, index) => <li key={index}>{action}</li>)}</ul>
                                    </li>
                                    <li>Check the award in Steam or Ubisoft Connect, close the game, and restore the original backed-up slot.</li>
                                </ol>
                                <button className="button primary" disabled={!!busy} onClick={() => prepare(true)}>Download test ZIP</button>
                            </section>}
                        </section>
                    </div>
                </div>
            </main>
            <footer className="page-width footer"><span>Independent community tool</span><span>Files stay in your browser.</span></footer>
        </>
    );
}
