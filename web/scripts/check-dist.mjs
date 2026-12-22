import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dist = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const { site } = JSON.parse(await readFile(new URL("../goatcounter.json", import.meta.url), "utf8"));
const files = await readdir(dist, { recursive: true, withFileTypes: true });
const fingerprints = [
  "Synthetic fixture",
  "Synthetic historical entry",
  "Synthetic companion entry",
  "Synthetic root record",
];
let foundIndex = false;
let foundScript = false;
let foundZipLicense = false;
let foundFontLicense = false;
for (const file of files) {
  if (file.isDirectory()) continue;
  const isIndex = file.parentPath === dist && file.name === "index.html";
  const isZipLicense = file.parentPath === dist && file.name === "zip.js-LICENSE.txt";
  const isFontLicense = file.parentPath === dist && file.name === "fonts-LICENSE.txt";
  const isNotice = (file.parentPath === dist && file.name === "THIRD-PARTY-NOTICES.md") || isZipLicense || isFontLicense;
  const isAsset = file.parentPath === join(dist, "assets");
  const extension = extname(file.name);
  assert.ok(
    file.isFile() && (isIndex || isNotice || (isAsset && [".js", ".css", ".svg", ".png", ".webp", ".woff2"].includes(extension))),
    `Unexpected deployable file: ${join(file.parentPath, file.name)}`,
  );
  foundIndex ||= isIndex;
  foundScript ||= extension === ".js";
  foundZipLicense ||= isZipLicense;
  foundFontLicense ||= isFontLicense;
  const bytes = await readFile(join(file.parentPath, file.name));
  if (isIndex) {
    const markup = bytes.toString("utf8").replace(/&#(?:39|x27);/gi, "'");
    assert.ok(markup.includes("connect-src 'none'"), "Missing the production connection policy");
    const images = site ? "img-src data: https://" + site + "/count;" : "img-src data:;";
    assert.ok(markup.includes(images), "Unexpected image policy");
    assert.ok(markup.includes("script-src 'self';"), "External scripts must remain blocked");
    assert.ok(markup.includes("worker-src blob:"), "The save worker must inherit the document policy");
    assert.ok(markup.includes("/tlc-achievement-recovery/assets/"), "Missing the GitHub Project Pages base path");
  }
  assert.ok(!bytes.includes(Buffer.from([0x50, 0x4b, 0x03, 0x04])), `ZIP signature in ${file.name}`);
  for (const fingerprint of fingerprints) {
    assert.ok(!bytes.includes(fingerprint), `Synthetic fixture content in ${file.name}`);
  }
}
assert.ok(foundIndex && foundScript, "Missing web build entry point or scripts");
assert.ok(foundFontLicense, "Missing font license notices");
assert.ok(foundZipLicense, "Missing the zip.js worker license notice");
