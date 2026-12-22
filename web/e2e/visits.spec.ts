import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const published = "https://maestromephisto.github.io/tlc-achievement-recovery/";
const config = new URL("../goatcounter.json", import.meta.url);

test("the hosted app counts only a fixed path and works if the counter is blocked", async ({ context, page }) => {
    const { site } = JSON.parse(await readFile(config, "utf8"));
    test.skip(!site, "No hosted counter configured");
    const requests: object[] = [];
    // Serve the production build entirely from disk. No requests reach Pages or GoatCounter.
    await context.route("**/*", async route => {
        const request = route.request();
        const url = new URL(request.url());
        const path = url.origin + url.pathname;
        if (url.protocol === "blob:" && url.origin === new URL(published).origin) {
            // WebKit exposes the local ZIP reader's in-memory blob to Playwright.
            await route.continue();
        } else if (path === published) {
            await route.fulfill({ path: fileURLToPath(new URL("../dist/index.html", import.meta.url)) });
        } else if (path.startsWith(published) && /^assets\/[\w.-]+$/.test(path.slice(published.length))) {
            await route.fulfill({ path: fileURLToPath(new URL("../dist/" + path.slice(published.length), import.meta.url)) });
        } else {
            const headers = await request.allHeaders();
            requests.push({ method: request.method(), type: request.resourceType(), url: request.url(),
                referrer: headers.referer, cookie: headers.cookie });
            await route.abort();
        }
    });
    await page.addInitScript(() => {
        Object.defineProperty(navigator, "webdriver", { value: false });
        Object.defineProperty(navigator, "userAgent", { value: "TLC test browser" });
        Object.defineProperty(navigator, "doNotTrack", { value: null });
        Object.defineProperty(navigator, "globalPrivacyControl", { value: false });
    });
    await page.goto(published + "?private=excluded#excluded");
    await expect(page.locator(".visit-notice")).toBeVisible();
    await page.locator(".language-select").selectOption("it");
    await expect(page.locator(".visit-notice")).toContainText("Statistiche sulle visite");
    await page.locator("#source-zip").setInputFiles({
        name: "private-name.zip", mimeType: "application/zip", buffer: Buffer.from("invalid input"),
    });
    await expect(page.getByRole("alert")).toBeVisible();
    await expect.poll(() => requests).toEqual([{
        method: "GET", type: "image", url: "https://" + site + "/count?p=/tlc-achievement-recovery",
        referrer: undefined, cookie: undefined,
    }]);
    await expect(page.locator(".hero")).toBeVisible();
});
