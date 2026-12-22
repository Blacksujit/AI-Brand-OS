// Run: node --import ./test/alias.mjs --test lib/sources/openLines.test.ts
// "Post on LinkedIn" waits until every line has a source (spec 038).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SentenceAttribution } from "@/lib/sources/attribute";
import { cutLine, openSources } from "./openLines.ts";

const line = (text: string, status: SentenceAttribution["status"], unsourced: string[] = []): SentenceAttribution => ({
  text,
  status,
  sources: [],
  unsourced,
});

const CLOSED = "We closed the books in 4 days.";
const SAVED = "It saved us 40 hours.";
const LOVED = "Every client loved the new process.";
const POST = `${CLOSED}\n\n${LOVED} ${SAVED}`;
const SENTENCES = [line(CLOSED, "sourced"), line(LOVED, "unsourced"), line(SAVED, "unsourced", ["40"])];

test("a line flagged for its number shows once, as the number; a line with no source at all shows as the line", () => {
  assert.deepEqual(openSources(POST, { unsupported: ["40"], sentences: SENTENCES }), { items: ["40"], lines: [LOVED] });
});

test("taking both out leaves nothing open", () => {
  assert.deepEqual(openSources(CLOSED, { unsupported: ["40"], sentences: SENTENCES }), { items: [], lines: [] });
});

test("rewording a line closes it: the author wrote it now", () => {
  const text = `${CLOSED}\n\nTwo clients asked to keep the new process.`;
  assert.deepEqual(openSources(text, { unsupported: [], sentences: SENTENCES }).lines, []);
});

test("sourced and linking lines never hold the post back", () => {
  const sentences = [line(CLOSED, "sourced"), line("That was it.", "linking")];
  assert.deepEqual(openSources(`${CLOSED} That was it.`, { unsupported: [], sentences }), { items: [], lines: [] });
});

test("the same line written twice is listed once", () => {
  const twice = [line(LOVED, "unsourced"), line(LOVED, "unsourced")];
  assert.deepEqual(openSources(`${LOVED} ${LOVED}`, { unsupported: [], sentences: twice }).lines, [LOVED]);
});

test("cutLine removes only that line and keeps the breaks around it", () => {
  assert.equal(cutLine(POST, LOVED), `${CLOSED}\n\n${SAVED}`);
  assert.equal(cutLine(POST, SAVED), `${CLOSED}\n\n${LOVED}`);
  assert.equal(cutLine(`${LOVED}\n\n${CLOSED}`, LOVED), CLOSED);
  assert.equal(cutLine(`${CLOSED}\n${LOVED}\n\n${SAVED}`, LOVED), `${CLOSED}\n\n${SAVED}`);
});

test("cutLine clears a line that holds an abbreviation, or sits inside a longer one", () => {
  const doctor = "Dr. Rao approved every change.";
  const text = `${CLOSED} ${doctor}`;
  assert.equal(cutLine(text, doctor), CLOSED);
  assert.equal(cutLine("And we won. Then we won.", "we won."), "And we won. Then we won.");
});

test("cutLine takes out every copy, and nothing when the line is not there", () => {
  assert.equal(cutLine(`${LOVED} ${CLOSED} ${LOVED}`, LOVED), CLOSED);
  assert.equal(cutLine(POST, "Not here."), POST);
});
