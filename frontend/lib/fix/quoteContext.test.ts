import assert from "node:assert/strict";
import { test } from "node:test";
import { quoteContext, QUOTE_CONTEXT_MAX } from "@/lib/fix/quoteContext";

const DRAFT = "We closed the books in 4 days. It was a real game changer. It shows the power of teamwork.";

test("the quote sits in its own sentence, not the whole draft", () => {
  assert.deepEqual(quoteContext(DRAFT, "game changer"), { before: "It was a real ", quote: "game changer", after: "." });
});

test("a quote that is the whole sentence has nothing around it", () => {
  assert.deepEqual(quoteContext(DRAFT, "It was a real game changer."), { before: "", quote: "It was a real game changer.", after: "" });
});

test("a quote that isn't in the draft is shown alone", () => {
  assert.deepEqual(quoteContext(DRAFT, "synergy"), { before: "", quote: "synergy", after: "" });
  assert.deepEqual(quoteContext("", "synergy"), { before: "", quote: "synergy", after: "" });
});

test("a quote across two sentences, or cut short with an ellipsis, is shown alone", () => {
  assert.deepEqual(quoteContext(DRAFT, "4 days. It was"), { before: "", quote: "4 days. It was", after: "" });
  assert.deepEqual(quoteContext(DRAFT, "It shows the pow…"), { before: "", quote: "It shows the pow…", after: "" });
});

test("double spaces in the draft don't hide the quote: the server tidies them in the quote", () => {
  assert.deepEqual(quoteContext("A real  game   changer for us.", "game changer"), { before: "A real ", quote: "game changer", after: " for us." });
});

test("a long run-on sentence is cut at whole words on both sides", () => {
  const { before, quote, after } = quoteContext(`${"alpha ".repeat(60)}game changer${" omega".repeat(60)}`, "game changer");
  assert.equal(quote, "game changer");
  assert.match(before, /^… (alpha )+$/);
  assert.match(after, /^( omega)+ …$/);
  assert.ok(before.length <= QUOTE_CONTEXT_MAX + 2);
  assert.ok(after.length <= QUOTE_CONTEXT_MAX + 2);
});

test("a cut never leaves half a word touching the quote", () => {
  const { before, after } = quoteContext(`${"x".repeat(300)}game${"y".repeat(300)}`, "game");
  assert.equal(before, "…");
  assert.equal(after, "…");
});
