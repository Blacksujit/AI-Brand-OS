// Run: node --test lib/channels/limits.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHANNEL_LIMITS, packIntoParts, validateParts, weightedLength } from "./limits.ts";

test("weightedLength: X counts any link as 23 and wide characters as 2", () => {
  assert.equal(weightedLength("hello", "x"), 5);
  assert.equal(weightedLength(`read https://example.com/${"a".repeat(80)}`, "x"), 5 + 23);
  assert.equal(weightedLength("日本", "x"), 4);
  assert.equal(weightedLength("ship it 🚀", "x"), 8 + 2);
  // Curly quotes and en dashes are in X's light ranges.
  assert.equal(weightedLength("“ok” – fine", "x"), 11);
});

test("weightedLength: other channels count code points, so an emoji is 1", () => {
  assert.equal(weightedLength("ship it 🚀", "threads"), 9);
  assert.equal(weightedLength(`https://example.com/${"a".repeat(80)}`, "linkedin"), 100);
});

test("validateParts reports empty, too many posts, and over-long posts", () => {
  assert.deepEqual(validateParts(["fine"], "x"), []);
  assert.deepEqual(validateParts([], "x"), ["empty"]);
  assert.deepEqual(validateParts(["a", "b"], "threads"), ["2 posts, max 1"]);
  assert.deepEqual(validateParts(["x".repeat(281)], "x"), ["post 1 is 281 characters, max 280"]);
});

test("packIntoParts leaves text that fits alone", () => {
  assert.deepEqual(packIntoParts("  Short post.  ", "x"), { channel: "x", parts: ["Short post."], truncated: false });
});

test("packIntoParts splits at sentences and keeps every part within the limit", () => {
  const sentence = "We cut the build from 14 minutes to 3 by caching the dependency layer once.";
  const text = Array.from({ length: 8 }, () => sentence).join(" ");
  const version = packIntoParts(text, "x");
  assert.equal(version.truncated, false);
  assert.ok(version.parts.length > 1 && version.parts.length <= CHANNEL_LIMITS.x.maxParts);
  assert.deepEqual(validateParts(version.parts, "x"), []);
  for (const part of version.parts) assert.ok(part.endsWith("."), `part should end at a sentence: ${part}`);
  assert.equal(version.parts.join(" "), text);
});

test("packIntoParts breaks an over-long sentence at words", () => {
  const words = Array.from({ length: 120 }, (_, i) => `word${i}`).join(" ");
  const version = packIntoParts(words, "x");
  assert.deepEqual(validateParts(version.parts, "x"), []);
  assert.equal(version.parts.join(" "), words);
});

test("packIntoParts cuts past maxParts and marks the cut with an ellipsis", () => {
  const text = Array.from({ length: 30 }, (_, i) => `Paragraph ${i} has one plain sentence in it that runs a little long.`).join("\n\n");
  const threads = packIntoParts(text, "threads");
  assert.equal(threads.truncated, true);
  assert.equal(threads.parts.length, 1);
  assert.ok(threads.parts[0]?.endsWith("…"));
  assert.deepEqual(validateParts(threads.parts, "threads"), []);

  const x = packIntoParts(text, "x");
  assert.equal(x.truncated, true);
  assert.equal(x.parts.length, CHANNEL_LIMITS.x.maxParts);
  assert.deepEqual(validateParts(x.parts, "x"), []);
});

test("packIntoParts keeps a paragraph break as a blank line inside one part", () => {
  const text = `${"First paragraph sentence. ".repeat(6).trim()}\n\nSecond paragraph.\n\n${"Third part runs on. ".repeat(20).trim()}`;
  const version = packIntoParts(text, "threads");
  assert.ok(version.parts[0]?.includes("\n\nSecond paragraph."));
});
