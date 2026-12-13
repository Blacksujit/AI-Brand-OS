import assert from "node:assert/strict";
import { test } from "node:test";
import { quickCheck, quickPhrases } from "@/features/waitlist/quickCheck";

const BUZZ = "Thrilled to announce our cutting-edge platform. Excited to share this journey with you all.";

test("a buzzword post is marked and counted", () => {
  const result = quickCheck(BUZZ);
  assert.equal(result.kind, "marked");
  if (result.kind === "marked") assert.ok(result.count >= 2);
});

test("a plain specific post marks nothing", () => {
  const result = quickCheck("We lost the Pune client on Tuesday because our invoice went out 9 days late. Now invoices go out on day 1.");
  assert.deepEqual(result, { kind: "none" });
});

test("hashtags alone are never marked", () => {
  const post = "We moved the nightly job from cron to a queue last week and it stopped dropping runs.\n#AIBrandOS #Hackathon #OpenSource #BuildInPublic";
  assert.deepEqual(quickPhrases(post).filter((p) => p.startsWith("#")), []);
  assert.deepEqual(quickCheck(post), { kind: "none" });
});

test("hashtags are not counted next to real marks", () => {
  const plain = quickCheck(BUZZ);
  const tagged = quickCheck(`${BUZZ}\n#AIBrandOS #Hackathon #OpenSource #BuildInPublic`);
  assert.deepEqual(tagged, plain);
});

test("empty, link and code input are not scored", () => {
  assert.deepEqual(quickCheck("   "), { kind: "empty" });
  assert.equal(quickCheck("https://www.linkedin.com/posts/someone-activity-123").kind, "refused");
});
