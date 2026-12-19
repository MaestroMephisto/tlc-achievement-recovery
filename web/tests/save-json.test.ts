import assert from "node:assert/strict";
import test from "node:test";
import { addInteger, record, SaveDocument, SaveFloat } from "../src/save-json";

test("reads long JSON strings without matching the entire token in a regex", (t) => {
    const text = "a".repeat(10_000_000) + '"\\caffè';
    const input = JSON.stringify(text);
    const exec = RegExp.prototype.exec;
    t.mock.method(RegExp.prototype, "exec", function (this: RegExp, value: string) {
        const result = exec.call(this, value);
        // This fails on a whole-token matcher even if the regex engine has enough stack.
        if (value === input && result) assert.ok(result[0].length <= 1, "The regex consumed the string token");
        return result;
    });
    const document = new SaveDocument(input);
    assert.equal(document.data, text);
    assert.throws(() => new SaveDocument('"\\q"'), /Invalid JSON string/);
});

test("no-op round trip retains exact JSON text and 64-bit values", () => {
    const raw = '{ "clock": 9223372036854775807, "min": -9223372036854775808, "rate": 1.230004560E-08, "location": "caffè شاهباز" }\n';
    const document = new SaveDocument(raw);
    const data = record(document.data, "synthetic root");
    assert.equal(data.clock, 9223372036854775807n);
    assert.equal(data.min, -9223372036854775808n);
    assert.ok(data.rate instanceof SaveFloat);
    assert.equal(data.rate.token, "1.230004560E-08");
    assert.equal(document.output(), raw);
});

test("patching one field keeps lexical spelling of unrelated tokens and records", () => {
    const text = '{"outside":[0e+1],"target":{}}';
    const document = new SaveDocument(text);
    const target = record(record(document.data, "synthetic root").target, "synthetic target");
    target.value = 29;
    document.recordChange(target, "synthetic update");
    assert.equal(document.output(), '{"outside":[0e+1],"target":{"value":29}}');
});

test("verified output matches the edited model and rejects unrecorded edits", () => {
    const document = new SaveDocument('{"kept":1.50,"target":{"value":0},"other":{"value":5}}');
    const root = record(document.data, "synthetic root");
    const target = record(root.target, "synthetic target");
    target.value = 29;
    document.recordChange(target, "synthetic update");
    assert.equal(document.verifiedOutput(), '{"kept":1.50,"target":{"value":29},"other":{"value":5}}');
    record(root.other, "synthetic other").value = 1;
    assert.throws(() => document.verifiedOutput(), /does not match the intended changes/);
});

test("adds to a large integer without conversion to Number", () => {
    assert.equal(addInteger(9223372036854775000n, 1950), 9223372036854776950n);
    assert.equal(addInteger(9007199254740991, 1), 9007199254740992n);
});

test("formats a changed large float like the Python reference", () => {
    const updated = addInteger(new SaveFloat(1e16, "1e+16"), 1950);
    assert.ok(updated instanceof SaveFloat);
    assert.equal(updated.token, "1.000000000000195e+16");
});

test("resizing an array preserves the spelling and spacing of retained entries", () => {
    const text = '{"target":{"items":[ "\\u0061" , "removed", "a" ]}}';
    const document = new SaveDocument(text);
    const target = record(record(document.data, "synthetic root").target, "synthetic target");
    target.items = ["a", "a"];
    document.recordChange(target, "filter items");
    assert.equal(document.verifiedOutput(), '{"target":{"items":[ "\\u0061" , "a" ]}}');
});

test("ambiguous patches, invalid surrogates and distinct duplicate keys are rejected", () => {
    assert.throws(() => new SaveDocument('{"a":0,"\\u0061":1}'), /Duplicate JSON object key/);
    assert.throws(() => new SaveDocument('"\\ud800"'), /Invalid Unicode/);
    const document = new SaveDocument('{"left":{"value":0},"right":{"value":0}}');
    const left = record(record(document.data, "synthetic root").left, "left record");
    left.value = 1;
    assert.throws(() => document.recordChange(left, "synthetic update"), /unique target record/);
});
