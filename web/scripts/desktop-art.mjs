// Render the site's local artwork once. Stock Tk 8.6 reads PNG but not JPEG or web fonts.
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const out = new URL("../../desktop/art/", import.meta.url);
await mkdir(out, { recursive: true });
async function asset(name, type) {
  const bytes = await readFile(new URL("../src/art/" + name, import.meta.url));
  return "data:" + type + ";base64," + bytes.toString("base64");
}

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL });
try {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><style>
    @font-face { font-family: Prince; src: url(${await asset("PRINP___.ttf", "font/ttf")}); }
    body { margin: 0 }
    #scene {
      width: 660px; height: 166px;
      background:
        linear-gradient(0deg,#070f1e 0%, transparent 28%),
        linear-gradient(90deg,#070f1e, transparent 46% 58%, #070f1e),
        url(${await asset("steam-library-hero.jpg", "image/jpeg")}) center top / auto var(--size,260px);
    }
    .compact #scene { width: 420px; height: 112px; --size: 180px }
    .compact #title { width: 174px; height: 108px; font-size: 19px }
    .compact #title img { width: 158px; margin: -8px auto -10px }
    #title { width: 248px; height: 150px; overflow: hidden; text-align: center; color: #fff4dc; font: 26px/1.5 Prince }
    #title img { display: block; width: 224px; margin: -14px auto -14px }
    span { color: #ffca72; margin-left: 6px }
    img { display: block }
    #ornament { width: 170px }
  </style>
  <div id="scene"></div>
  <div id="title"><img src="${await asset("steam-logo.png", "image/png")}">TLC<span>Recovery</span></div>
  <img id="ornament" src="${await asset("ornament.svg", "image/svg+xml")}">
  <img id="icon" width="32" height="32" src="${await asset("steam-client.ico", "image/x-icon")}">`);
  await page.evaluate(async () => {
    await document.fonts.load("26px Prince");
    await Promise.all([...document.images].map(img => img.decode()));
  });
  for (const id of ["scene", "title", "ornament", "icon", "scene-small", "title-small"]) {
    if (id === "scene-small") await page.locator("body").evaluate(body => body.classList.add("compact"));
    await page.locator("#" + id.split("-")[0]).screenshot({
      path: fileURLToPath(new URL(id + ".png", out)), omitBackground: true,
    });
  }
} finally {
  await browser.close();
}
