import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const python = process.env.PYTHON || "python";
const syntheticSaves = fileURLToPath(new URL("./synthetic_saves.py", import.meta.url));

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
  await page.getByRole("button", { name: "Analyze save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Air Dancer", exact: true })).toBeVisible();
  await expect(page.locator(".objective-evidence").filter({ hasText: /37\s*\/\s*30/ })).toHaveCount(1);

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
  await page.getByRole("checkbox", { name: /Air Dancer/ }).check();
  await page.getByRole("checkbox", { name: /I already earned the selected objectives/ }).check();
  await page.getByRole("button", { name: "Preview repair", exact: true }).click();
  await expect(page.locator(".repair-changes")).toContainText("stat 871282877 -> 29");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download test ZIP", exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("synthetic-base_TEST.zip");
  await download.saveAs(repaired);
  execFileSync(python, ["-B", syntheticSaves, "verify", original, repaired]);

  expect(unexpectedRequests).toEqual([]);
});

test("rejects malformed input and keeps inspection and repair disabled", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("Save ZIP", { exact: true }).setInputFiles({
    name: "synthetic-corrupted.zip", mimeType: "application/zip", buffer: Buffer.from("invalid ZIP"),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("button", { name: "Analyze save", exact: true })).toBeDisabled();
  await page.getByRole("tab", { name: "Repair", exact: true }).click();
  await expect(page.getByRole("button", { name: "Analyze active save", exact: true })).toBeDisabled();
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
