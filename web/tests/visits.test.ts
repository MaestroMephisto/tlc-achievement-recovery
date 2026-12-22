import assert from "node:assert/strict";
import test from "node:test";
import { canCountVisit } from "../src/visits.ts";

const page = {
    origin: "https://maestromephisto.github.io",
    pathname: "/tlc-achievement-recovery/",
    framed: false,
    automated: false,
    doNotTrack: null,
    globalPrivacyControl: false,
};

test("count only the published app, with no tracking in frames or automated browsers", () => {
    assert.ok(canCountVisit(page));
    assert.ok(canCountVisit({ ...page, pathname: page.pathname + "index.html" }));
    for (const change of [
        { origin: "null" }, { origin: "http://localhost:4173" },
        { origin: "https://other.github.io" }, { pathname: "/some-other-app/" },
        { framed: true }, { automated: true }, { doNotTrack: "1" }, { globalPrivacyControl: true },
    ]) assert.equal(canCountVisit({ ...page, ...change }), false);
});
