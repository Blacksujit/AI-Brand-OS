import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_SEGMENTS, sampleText } from "@/features/sample/sampleDraft";

const marks = SAMPLE_SEGMENTS.filter((s) => s.kind === "mark");

test("every marked phrase occurs in the sample text exactly once", () => {
  const text = sampleText();
  for (const m of marks) {
    assert.equal(text.split(m.text).length - 1, 1, `"${m.text}" must appear once`);
  }
});

test("margin notes stay at three words or fewer", () => {
  for (const m of marks) {
    if (m.kind === "mark") assert.ok(m.note.split(/\s+/).length <= 3, m.note);
  }
});

test("the sample keeps four marks, one of them circled", () => {
  assert.equal(marks.length, 4);
  assert.equal(marks.filter((m) => m.kind === "mark" && m.style === "circle").length, 1);
});
