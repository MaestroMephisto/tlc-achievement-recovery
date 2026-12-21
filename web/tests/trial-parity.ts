// Local bridge for tests/test_trials.py. Return fingerprints, never save contents.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { applyTrial, availableTrials } from "../src/trials";

const source = readFileSync(0, "utf8");
const results = availableTrials(source).map(trial => {
    const { text } = applyTrial(source, trial);
    return [trial.objectiveId, trial.method, createHash("sha256").update(text).digest("hex")];
});
process.stdout.write(JSON.stringify(results));
