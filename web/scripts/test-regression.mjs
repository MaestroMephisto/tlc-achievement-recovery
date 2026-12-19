import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const regression = fileURLToPath(new URL("../../tests/web_regression.py", import.meta.url));
const root = fileURLToPath(new URL("../../", import.meta.url));
const result = spawnSync(process.env.PYTHON || "python", ["-B", regression], {
  cwd: root,
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
