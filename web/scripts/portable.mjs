// Package the app and license notices as one offline page with a hash-based CSP.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const target = process.argv[2] ? resolve(process.argv[2]) : resolve(root, "../dist/TLC-Recovery.html");
// file: pages have opaque origins. Some browsers cannot share local Files with module workers.
const bundle = await build({
  root, mode: "portable", logLevel: "error", build: { write: false },
  resolve: { alias: { "./worker-client": join(root, "src/portable-client.ts") } },
});
const files = bundle.output;
function read(suffix) {
  const found = files.filter(file => file.fileName.endsWith(suffix));
  assert.equal(found.length, 1, "Expected one portable asset matching " + suffix);
  const [file] = found;
  return String(file.type === "chunk" ? file.code : file.source).replaceAll("\r\n", "\n");
}
const script = read(".js");
const style = read(".css");
assert.doesNotMatch(script, /<\/script/i);
assert.doesNotMatch(style, /<\/style/i);
const hash = source => "'sha256-" + createHash("sha256").update(source).digest("base64") + "'";
const notices = [await readFile(join(root, "../LICENSE"), "utf8"), read("THIRD-PARTY-NOTICES.md"), read("zip.js-LICENSE.txt"), read("fonts-LICENSE.txt")];
const licenses = notices.join("\n").replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const html = read("index.html")
  .replace("script-src &#39;self&#39;", "script-src " + hash(script))
  .replace("style-src &#39;self&#39;", "style-src " + hash(style))
  .replace(/<script [^>]+src="[^"]+\.js"><\/script>/, () => '<script type="module">' + script + "</script>")
  .replace(/<link [^>]+href="[^"]+\.css">/, () => "<style>" + style + "</style>")
  .replace("</body>", () => '<template id="licenses">' + licenses + "</template></body>");
assert.ok(html.includes("connect-src &#39;none&#39;") && html.includes("worker-src blob:"));
assert.ok(html.includes("img-src data:;"));
assert.doesNotMatch(html, /goatcounter/i);
assert.ok(html.includes(hash(script)) && html.includes(hash(style)) && html.includes(script) && html.includes(style));
await mkdir(dirname(target), { recursive: true });
await writeFile(target, html);
console.log(target);
