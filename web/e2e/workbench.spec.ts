import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

const python = process.env.PYTHON || "python";
const syntheticSaves = fileURLToPath(new URL("./synthetic_saves.py", import.meta.url));

test("the portable page makes a trial ZIP offline without a server", async ({ page, context }, testInfo) => {
  const directory = testInfo.outputPath();
  await mkdir(directory, { recursive: true });
  execFileSync(python, ["-B", syntheticSaves, "create", directory]);
  const portable = testInfo.outputPath("TLC-Recovery.html");
  execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/portable.mjs", import.meta.url)), portable]);
  await context.setOffline(true);
  await page.goto(pathToFileURL(portable).href);
  await expect(page.locator(".visit-notice")).toHaveCount(0);
  await expect(page.locator(".hero")).toBeVisible();
  await expect.poll(() => page.evaluate(() =>
    Array.from(document.fonts).filter(face => face.status === "loaded").map(face => face.family.replace(/["']/g, "")).sort()
  )).toEqual(expect.arrayContaining(["Cinzel", "DM Sans", "PrinceofPersia"]));
  const icon = await readFile(new URL("../src/art/steam-client.ico", import.meta.url));
  const logo = await readFile(new URL("../src/art/steam-logo.png", import.meta.url));
  const embeddedIcon = "data:image/x-icon;base64," + icon.toString("base64");
  expect(await page.locator('link[rel="icon"]').getAttribute("href") === embeddedIcon).toBe(true);
  expect(await page.locator(".wordmark img").getAttribute("src") === embeddedIcon).toBe(true);
  const title = page.getByRole("img", { name: "Prince of Persia: The Lost Crown" });
  expect(await title.getAttribute("src") === "data:image/png;base64," + logo.toString("base64")).toBe(true);
  await expect(title).toHaveJSProperty("naturalWidth", 640);
  const background = await page.locator(".hero").evaluate(el => getComputedStyle(el, "::before").backgroundImage);
  const banner = await readFile(new URL("../src/art/steam-library-hero.jpg", import.meta.url));
  expect(background.includes("data:image/jpeg;base64," + banner.toString("base64"))).toBe(true);
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.getByRole("link", { name: "Read the full guide" })).toHaveAttribute("href", /guides\/Guide_EN.md$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.locator("#source-zip").setInputFiles(testInfo.outputPath("synthetic-candidate.zip"));
  const row = page.locator('[data-objective="time-served"]');
  await row.getByRole("combobox").selectOption("locked");
  await row.locator('[data-trial="replay"]').check();
  await row.getByRole("button", { name: "Repair", exact: true }).click();
  await page.locator(".trial-confirmation input").check();
  await page.locator(".earned-confirmation input").check();
  await page.getByRole("button", { name: "Preview repair" }).click();
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download test ZIP" }).click();
  expect((await event).suggestedFilename()).toBe("synthetic-candidate_time-served_replay_TEST.zip");
});

test("analyzes, compares and repairs synthetic saves without data requests", async ({ context, page, baseURL }, testInfo) => {
  const original = testInfo.outputPath("synthetic-base.zip");
  const other = testInfo.outputPath("synthetic-other.zip");
  const repaired = testInfo.outputPath("synthetic-base_TEST.zip");
  const directory = testInfo.outputPath();
  await mkdir(directory, { recursive: true });
  execFileSync(python, ["-B", syntheticSaves, "create", directory]);

  const assets = await readdir(new URL("../dist/assets/", import.meta.url));
  const publicURLs = new Set([baseURL, ...assets.map((file) => new URL(`assets/${file}`, baseURL).href)]);
  const unexpectedRequests: string[] = [];
  await context.route(/^https?:\/\//, async (route) => {
    const request = route.request();
    if (request.method() === "GET" && publicURLs.has(request.url())) {
      await route.continue();
    } else {
      unexpectedRequests.push(`${request.method()} ${request.url()}`);
      await route.abort();
    }
  });
  await context.routeWebSocket(/^wss?:\/\//, async (socket) => {
    unexpectedRequests.push(`WebSocket ${socket.url()}`);
    await socket.close();
  });

  await page.goto("./");
  const workerEvent = page.waitForEvent("worker");
  await page.getByLabel("Save ZIP", { exact: true }).setInputFiles(original);
  expect((await workerEvent).url()).toMatch(/^blob:/);
  await expect(page.getByRole("heading", { name: "Air Dancer", exact: true })).toBeVisible();
  await expect(page.locator(".objective-evidence").filter({ hasText: /37\s*\/\s*30/ })).toHaveCount(1);

  const experimental = page.locator('[data-objective="time-served"]');
  await expect(experimental).toBeVisible();
  await page.locator(".language-select").selectOption("it");
  await expect(experimental.getByRole("heading")).toHaveText("Ora d'aria");
  await expect(page.locator('[data-objective="air-dancer"] h5')).toHaveText("Danza in aria");
  await expect(experimental.getByRole("combobox")).toHaveAccessibleName(/Ora d'aria/);
  const names = page.getByLabel("Nomi achievement", { exact: true });
  await names.selectOption("en");
  await expect(experimental.getByRole("heading")).toHaveText("Time Served");
  await expect(experimental.getByRole("combobox")).toHaveAccessibleName(/Premio sulla piattaforma · Time Served/);
  await names.selectOption("both");
  await expect(experimental.getByRole("heading")).toHaveText("Ora d'aria (Time Served)");
  await page.locator(".language-select").selectOption("en");
  await expect(experimental).toContainText("Experimental");
  await experimental.getByText("Technical details", { exact: true }).click();
  await expect(experimental).toContainText("Quest record not found");
  const amulets = page.locator('[data-objective="tools-of-a-prophet"]');
  await expect(amulets).toContainText("Experimental");
  await amulets.getByRole("combobox").selectOption("locked");
  await expect(amulets.locator("[data-trial]")).toHaveCount(0);
  const category = page.getByLabel("Show objectives", { exact: true });
  await category.selectOption("steam-dlc");
  await expect(page.getByRole("region", { name: "Mask of Darkness (Steam DLC)" }).locator("[data-objective]")).toHaveCount(11);
  const memory = page.locator('[data-objective="total-recall"]');
  await expect(memory).toContainText("memory fragment");
  await memory.getByRole("combobox").selectOption("locked");
  await expect(memory.getByRole("checkbox")).toHaveCount(0);

  await category.selectOption("ubisoft-core");
  const core = page.getByRole("region", { name: "Ubisoft Connect Core" });
  await expect(core.locator("[data-objective]")).toHaveCount(17);
  await expect(core.locator('[data-objective="wrathful-challenge"]')).toContainText("Win against seven Wraths.");
  await expect(core.locator('[data-objective="wak-wak-tisane"]')).toContainText("Mask of Darkness");
  await expect(core.locator('[data-objective="wak-wak-tisane"]')).toContainText("Unknown");
  await expect(core.locator('[data-objective="wrathful-challenge"]').getByRole("checkbox")).toHaveCount(0);

  await category.selectOption("steam-base");
  const air = page.locator('[data-objective="air-dancer"]');
  const selectAir = air.getByRole("checkbox");
  await expect(air).toContainText("Recorded as complete");
  await expect(selectAir).toBeDisabled();
  await air.getByRole("combobox").selectOption("locked");
  await selectAir.check();

  const snapshot = page.getByLabel("Snapshot", { exact: true });
  const analyzeButton = page.getByRole("button", { name: "Analyze save", exact: true });
  await snapshot.selectOption("101");
  await analyzeButton.click();
  await expect(selectAir).toBeDisabled();
  await expect(selectAir).not.toBeChecked();
  await expect(page.getByText(/historical snapshot. Open the active/)).toBeVisible();
  await snapshot.selectOption("");
  await analyzeButton.click();
  await selectAir.check();
  await air.getByRole("combobox").selectOption("unlocked");
  await expect(selectAir).not.toBeChecked();
  await expect(selectAir).toBeDisabled();
  await air.getByRole("combobox").selectOption("locked");
  await selectAir.check();

  const advanced = page.locator('[data-objective="honorable-end"]');
  await advanced.getByRole("combobox").selectOption("locked");
  await expect(advanced.getByRole("checkbox")).toBeDisabled();
  await selectAir.uncheck();
  await advanced.getByRole("checkbox").check();
  await expect(selectAir).toBeDisabled();
  await advanced.getByRole("checkbox").uncheck();
  await selectAir.check();

  await page.getByRole("tab", { name: "Compare", exact: true }).click();
  const compare = page.getByRole("button", { name: "Compare snapshots", exact: true });
  const changedCount = page.locator(".change").filter({
    has: page.getByText(/Air Dancer kills · Value$/),
  });
  await page.getByLabel("After snapshot").selectOption("101");
  await compare.click();
  await expect(page.getByText("synthetic-base.zip / 101", { exact: true })).toBeVisible();
  await expect(changedCount.locator(".change-before")).toHaveText(/^Before\s*37$/);
  await expect(changedCount.locator(".change-after")).toHaveText(/^After\s*31$/);
  const cells = page.locator("#panel-Compare table tbody tr").first().locator("td");
  await expect(cells.nth(1)).toHaveText(/m_gameStatsSaves\["871282877"\]$/);
  await expect(cells.nth(2)).toHaveText("m_value");

  const reportEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export full comparison" }).click();
  const report = await reportEvent;
  expect(report.suggestedFilename()).toBe("tlc-snapshot-comparison.json");
  const reportContents = await readFile(await report.path(), "utf8");
  expect(reportContents).toContain('"changes"');
  expect(reportContents).not.toContain("synthetic-base.zip");
  expect(reportContents).not.toContain("synthetic-other.zip");

  await page.getByRole("button", { name: "Two ZIPs", exact: true }).click();
  await page.getByLabel("Other save ZIP", { exact: true }).setInputFiles(other);
  await compare.click();
  await expect(page.getByText("synthetic-other.zip / 123", { exact: true })).toBeVisible();
  await expect(changedCount.locator(".change-before")).toHaveText(/^Before\s*37$/);
  await expect(changedCount.locator(".change-after")).toHaveText(/^After\s*31$/);

  await page.getByRole("tab", { name: "Repair", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: /Time Served|Tools of a Prophet|Wrathful Challenge|Wak Wak Tisane/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Selected objectives" })).toBeVisible();
  await expect(page.locator("#panel-Repair .repair-changes")).toContainText("Air Dancer");
  await page.getByRole("checkbox", { name: /I already earned the selected objectives/ }).check();
  await page.getByRole("button", { name: "Preview repair", exact: true }).click();
  await page.getByText("Technical details", { exact: true })
    .and(page.locator("#panel-Repair .results summary")).click();
  await expect(page.locator("#panel-Repair .results .repair-changes")).toContainText("stat 871282877 -> 29");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download test ZIP", exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("synthetic-base_TEST.zip");
  await download.saveAs(repaired);
  execFileSync(python, ["-B", syntheticSaves, "verify", original, repaired]);

  await page.getByRole("tab", { name: "Analyze", exact: true }).click();
  await air.getByRole("combobox").selectOption("unlocked");
  await page.getByRole("tab", { name: "Repair", exact: true }).click();
  await expect(page.getByRole("button", { name: "Download test ZIP", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Preview repair", exact: true })).toHaveCount(0);

  expect(unexpectedRequests).toEqual([]);
});

test("suggests a recovery from one ZIP when the player marks an experimental objective as locked", async ({ page }, testInfo) => {
  const directory = testInfo.outputPath();
  await mkdir(directory, { recursive: true });
  execFileSync(python, ["-B", syntheticSaves, "create", directory]);

  await page.goto("./");
  await page.getByLabel("Save ZIP", { exact: true }).setInputFiles(testInfo.outputPath("synthetic-candidate.zip"));
  const ore = page.locator('[data-objective="natural-resources"]');
  await ore.getByRole("combobox").selectOption("locked");
  await expect(ore.locator('[data-trial="replay"]')).toHaveAccessibleName(/all ingots.*Steam unlock on load/);
  for (const method of ["counter", "condition"]) {
    await expect(ore.locator(`[data-trial="${method}"]`)).not.toHaveAccessibleName(/Steam unlock/);
  }
  const objective = page.locator('[data-objective="time-served"]');
  const proposal = objective.getByText("Experimental suggestion for this save", { exact: true });
  await expect(objective).toContainText("Candidate conditions recorded as complete");
  await expect(objective.getByRole("combobox")).toHaveValue("unknown");
  await expect(proposal).toHaveCount(0);
  await objective.getByRole("combobox").selectOption("locked");
  await expect(proposal).toBeVisible();
  await expect(objective.locator('[data-suggestion="boss"]')).toContainText("Action step 2");
  await expect(objective).toContainText("preserving the defeat");
  const review = page.getByRole("button", { name: /Review selected repairs/ });
  await expect(objective.locator("[data-trial]")).toHaveCount(2);
  const community = "A player reported a Steam unlock with the web app after finishing the game.";
  await expect(objective.getByRole("radio", { name: /Replay just/ })).toHaveAccessibleName(/reported a Steam unlock/);
  await expect(objective.getByRole("radio", { name: /following steps/ })).not.toHaveAccessibleName(/reported/);
  await objective.locator('[data-trial="replay"]').check();
  const air = page.locator('[data-objective="air-dancer"]');
  await air.getByRole("combobox").selectOption("locked");
  await expect(air.getByRole("checkbox")).toBeDisabled();
  await objective.getByRole("button", { name: "Clear test" }).click();
  await air.getByRole("checkbox").check();
  await expect(objective.locator('[data-trial="sequence"]')).toBeDisabled();
  await air.getByRole("checkbox").uncheck();
  await objective.locator('[data-trial="replay"]').check();
  await review.click();
  const repair = page.locator("#panel-Repair");
  await expect(repair).toContainText(community);
  await expect(repair).not.toContainText("No in-game unlock has been confirmed");
  await expect(repair).toContainText("prevent loading");
  const preview = repair.getByRole("button", { name: "Preview repair" });
  await repair.locator(".earned-confirmation input").check();
  await expect(preview).toBeDisabled();
  await repair.locator(".trial-confirmation input").check();
  await preview.click();
  const download = repair.getByRole("button", { name: "Download test ZIP" });
  await expect(download).toBeVisible();
  await page.locator("#tab-Analyze").click();
  await objective.locator('[data-trial="sequence"]').check();
  await review.click();
  await expect(repair).not.toContainText(community);
  await expect(repair).toContainText("No in-game unlock has been confirmed");
  await expect(download).toHaveCount(0);
  await expect(preview).toBeDisabled();
  await repair.locator(".trial-confirmation input").check();
  await repair.locator(".earned-confirmation input").check();
  await preview.click();
  const event = page.waitForEvent("download");
  await download.click();
  expect((await event).suggestedFilename()).toBe("synthetic-candidate_time-served_sequence_TEST.zip");
  await repair.locator("[data-outcome]").selectOption("locked");
  const report = page.waitForEvent("download");
  await repair.locator("[data-report]").click();
  const data = JSON.parse(await readFile(await (await report).path(), "utf8"));
  expect(data).toEqual({ objectiveId: "time-served", method: "sequence", outcome: "locked" });
  await page.locator("#tab-Analyze").click();
  await objective.getByRole("combobox").selectOption("unlocked");
  await expect(proposal).toHaveCount(0);
  await expect(review).toBeDisabled();
  await page.locator("#tab-Repair").click();
  await expect(download).toHaveCount(0);
});

test("rejects malformed input and keeps inspection and repair disabled", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("Save ZIP", { exact: true }).setInputFiles({
    name: "synthetic-corrupted.zip", mimeType: "application/zip", buffer: Buffer.from("invalid ZIP"),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: "Analyze save", exact: true })).toBeDisabled();
  await page.getByRole("tab", { name: "Repair", exact: true }).click();
  await expect(page.getByRole("button", { name: "Choose objectives in Analyze", exact: true })).toBeDisabled();
});

test("the production policy blocks connections from a blob worker", async ({ page }) => {
  await page.goto("./");
  const connectionBlocked = await page.evaluate(async () => {
    const script = 'onmessage = async ({ data }) => { try { await fetch(data); postMessage(false); } catch { postMessage(true); } };';
    const url = URL.createObjectURL(new Blob([script], { type: "text/javascript" }));
    const worker = new Worker(url);
    try {
      return await new Promise<boolean>((resolve, reject) => {
        worker.onmessage = ({ data }: MessageEvent<boolean>) => resolve(data);
        worker.onerror = () => reject(new Error("CSP test worker could not start."));
        worker.postMessage(location.href);
      });
    } finally {
      worker.terminate();
      URL.revokeObjectURL(url);
    }
  });
  expect(connectionBlocked).toBe(true);
});

test.describe("localized repair instructions", () => {
  test.use({ locale: "it-IT" });

  test("combines only selected remedies and follows the current save and language", async ({ page }, testInfo) => {
    const directory = testInfo.outputPath();
    await mkdir(directory, { recursive: true });
    execFileSync(python, ["-B", syntheticSaves, "create", directory]);

    await page.goto("./");
    await expect(page.locator("html")).toHaveAttribute("lang", "it");
    await page.getByLabel("ZIP del salvataggio", { exact: true }).setInputFiles(testInfo.outputPath("synthetic-base.zip"));
    await expect(page.getByText(/Onde di Athra non registrate.*Focus Synthetic/)).toBeVisible();

    const choose = async (id: string) => {
      const row = page.locator(`[data-objective="${id}"]`);
      await row.getByRole("combobox").selectOption("locked");
      await row.getByRole("checkbox").check();
    };
    await choose("crystals");
    await choose("maneater");
    const filtro = page.getByLabel("Mostra obiettivi", { exact: true });
    await filtro.selectOption("ubisoft-core");
    await choose("mixologist");
    await page.getByRole("button", { name: /Rivedi le riparazioni selezionate/ }).click();
    await page.getByText("Altri obiettivi bloccati", { exact: true }).click();
    await expect(page.getByText(/Ripeti l’azione richiesta giocando normalmente/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Leggi la procedura di diagnosi" }))
      .toHaveAttribute("href", /Guida_IT\.md#altri-obiettivi-bloccati$/);
    const plan = page.getByRole("region", { name: "Cosa fare nel gioco" });
    await expect(plan.getByRole("listitem")).toHaveCount(3);
    await expect(plan).toContainText("Raccogli almeno un Cristallo del Tempo");
    await expect(plan).toContainText("La Manticora risulta già sconfitta.");
    await expect(plan).toContainText("ricompra tutti e tre i potenziamenti");
    await expect(plan).not.toContainText("The Silver Claw");

    await page.getByRole("button", { name: "Scegli gli obiettivi in Analizza" }).click();
    await filtro.selectOption("steam-base");
    await page.locator('[data-objective="maneater"]').getByRole("checkbox").uncheck();
    await filtro.selectOption("ubisoft-core");
    await choose("silver-claw");
    await page.getByRole("button", { name: /Rivedi le riparazioni selezionate/ }).click();
    await expect(plan).toContainText("Rompi la chela corazzata");
    await expect(plan).not.toContainText("Manticora");

    await page.getByRole("combobox", { name: "Lingua" }).selectOption("es");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    const spanishPlan = page.getByRole("region", { name: "Qué hacer en el juego" });
    await expect(spanishPlan).toContainText("viaje rápido de las Catacumbas");
    await expect(spanishPlan).toContainText("Recoge al menos un cristal del tiempo");
    await expect(page.locator("#panel-Repair .repair-changes")).toContainText("Mixologist");
    await page.getByRole("checkbox", { name: /Ya he conseguido los objetivos/ }).check();
    await page.getByRole("button", { name: "Ver vista previa" }).click();
    const previewPlan = page.getByRole("region", { name: "Prueba en el juego y restaura la copia de seguridad" });
    await expect(previewPlan).toContainText("restaura la ranura original");
    await expect(previewPlan).toContainText("Recoge al menos un cristal del tiempo");

    const previousZip = testInfo.outputPath("synthetic-base.zip");
    const replacement = testInfo.outputPath("synthetic-incomplete.zip");
    await page.getByLabel("ZIP de guardado", { exact: true }).setInputFiles({
      name: "synthetic-base.zip", mimeType: "application/zip", buffer: await readFile(replacement),
    });
    await expect(previewPlan).toHaveCount(0);
    const spanishFilter = page.getByLabel("Mostrar objetivos", { exact: true });
    await spanishFilter.selectOption("steam-base");
    const crystalRow = page.locator('[data-objective="crystals"]');
    await expect(crystalRow.getByRole("combobox")).toHaveValue("unknown");
    await crystalRow.getByRole("combobox").selectOption("locked");
    await expect(crystalRow.getByRole("checkbox")).toBeDisabled();
    await expect(crystalRow.getByRole("checkbox")).not.toBeChecked();
    await expect(spanishPlan).toHaveCount(0);
    await page.getByLabel("ZIP de guardado", { exact: true }).setInputFiles(previousZip);
    await expect(crystalRow.getByRole("combobox")).toHaveValue("unknown");

    await page.reload();
    await expect(page.getByRole("combobox", { name: "Idioma" })).toHaveValue("es");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.getByText("Ningún ZIP seleccionado")).toBeVisible();
  });
});

test("DLC trials require a locked award and show one anonymous action per preview", async ({ page }, testInfo) => {
  const directory = testInfo.outputPath();
  await mkdir(directory, { recursive: true });
  execFileSync(python, ["-B", syntheticSaves, "create", directory]);
  await page.goto("./");
  await page.locator("#source-zip").setInputFiles(testInfo.outputPath("synthetic-dlc.zip"));
  await page.locator("#objective-category").selectOption("steam-dlc");
  const row = page.locator('[data-objective="the-dead-die-twice"]');
  await expect(row.locator("[data-trial]")).toHaveCount(0);
  await row.getByRole("combobox").selectOption("locked");
  await expect(row.locator("[data-trial]")).toHaveCount(2);
  await row.locator('[data-trial="dlcAfterBoss"]').check();
  await row.getByRole("button", { name: "Repair", exact: true }).click();
  await page.locator(".trial-confirmation input").check();
  await page.locator(".earned-confirmation input").check();
  await page.getByRole("button", { name: "Preview repair" }).click();
  const changes = page.locator("#panel-Repair .repair-changes").last();
  await expect(changes).toContainText("#12");
  await expect(changes).not.toContainText("#16");
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download test ZIP" }).click();
  expect((await event).suggestedFilename()).toContain("the-dead-die-twice_dlcAfterBoss_TEST.zip");
});
