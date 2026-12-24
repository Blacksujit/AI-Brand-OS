import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { payableItems } from "@/features/offer/content";
import { SOURCES_COPY } from "@/features/sources/copy";
import { VAULT_COPY } from "@/features/vault/copy";

test("the limit headline counts the posts only when that many are listed", () => {
  assert.equal(STEP_COPY.limit.title(3, 3), "Three posts. All yours.");
  assert.equal(STEP_COPY.limit.title(1, 1), "One post. All yours.");
  assert.equal(STEP_COPY.limit.title(12, 50), "No free posts left.");
  assert.equal(STEP_COPY.limit.title(2, 3), "No free posts left.");
  assert.equal(STEP_COPY.limit.title(0, 3), "No free posts left.");
});

// One paywall everywhere (spec 035 S2): it names the price, taken from the offer so the two can't drift.
test("the paywall price line uses the Pro month price", () => {
  const line = REDPEN_COPY.paywallPrice(payableItems["pro-month"].amountInr);
  assert.match(line, /₹149/);
  assert.match(line, /30 days/);
  assert.equal(REDPEN_COPY.paywallLink, "Get Pro");
});

// The server flags numbers and names in one list (lib/fix/grounded.ts), so the note must fit both.
test("a flagged line names what the person never told us, or says the whole line has no source", () => {
  assert.equal(SOURCES_COPY.noSource(["40%"]), "You didn't tell us 40%.");
  assert.equal(SOURCES_COPY.noSource(["40%", "Apex Corp"]), "You didn't tell us 40% or Apex Corp.");
  assert.match(SOURCES_COPY.noSource([]), /this line/);
});

test("the finished post's lines read as sentences for one and for many", () => {
  assert.equal(STEP_COPY.post.praise("Maya"), "Nicely done, Maya.");
  assert.equal(STEP_COPY.post.praise(null), "Nicely done.");
  assert.match(STEP_COPY.post.noSource(1), /^One line has no source/);
  assert.match(STEP_COPY.post.noSource(2), /^2 lines have no source/);
  assert.equal(VAULT_COPY.keep.title(1), "Keep this fact for next time?");
  assert.equal(VAULT_COPY.keep.button(3), "Keep 3 facts");
  assert.equal(VAULT_COPY.keep.kept(1), "1 fact kept.");
});

// The free posts are per account, ever (spec 035 D1): "today" promised more tomorrow (spec 038).
test("the free count never promises more tomorrow", () => {
  assert.equal(REDPEN_COPY.remaining(2, false), "2 free posts left. They don't expire.");
  assert.equal(REDPEN_COPY.remaining(1, false), "1 free post left. It doesn't expire.");
  assert.equal(REDPEN_COPY.remaining(0, false), "That was your last free post.");
  assert.equal(REDPEN_COPY.remaining(199, true), "199 posts left on your code.");
  assert.equal(REDPEN_COPY.remaining(1, true), "1 post left on your code.");
});

test("the standard-questions note says nothing about AI", () => {
  assert.doesNotMatch(REDPEN_COPY.fallbackNote, /\bAI\b|model|resting/i);
});

test("the count on the way back from Google reads as a sentence", () => {
  assert.equal(STEP_COPY.back.left(3), "3 free posts left");
  assert.equal(STEP_COPY.back.left(1), "1 free post left");
  assert.equal(STEP_COPY.back.uses(3, 3), "This one uses the first.");
  assert.equal(STEP_COPY.back.uses(2, 3), "This one uses one.");
  assert.equal(STEP_COPY.back.uses(1, 3), "This one uses the last.");
});

test("the reason Post is off counts what is left to fix", () => {
  assert.match(STEP_COPY.post.held(1), /^1 line to fix/);
  assert.match(STEP_COPY.post.held(3), /^3 lines to fix/);
});

test("keeping one fact speaks of one", () => {
  const { keep } = VAULT_COPY;
  assert.equal(keep.onDesk(1), "It's on your desk for the next post.");
  assert.equal(keep.onDesk(2), "They're on your desk for the next post.");
  for (const line of [keep.ready(1), keep.already(1)]) assert.doesNotMatch(line, /them|these/);
});

// The receipt and /pay tell buyers to use "Have an access code?" on /try, so its first screen must have the field.
test("the first screen of /try has the access code field", () => {
  const screen = readFileSync("features/redpen/components/steps/StartStep.tsx", "utf8");
  assert.match(screen, /<CodeEntry onAccepted=\{onCode\} linkClass/);
  assert.equal(REDPEN_COPY.codeLabel, "Have an access code?");
});
