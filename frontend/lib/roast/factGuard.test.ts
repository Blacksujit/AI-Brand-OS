import { test } from "node:test";
import assert from "node:assert/strict";

import { keepsPostFacts, withFaithfulSummary } from "@/lib/roast/factGuard";
import { ROAST_FACT_RULE, ROAST_SYSTEM_PROMPT } from "@/lib/prompts/roast";

// Real posts and model summaries from staging, 2026-12-18 (spec 032).
const REPLIES =
  "Everyone says generic posts are ruining LinkedIn. Maybe. The fix: say one thing that happened this week, with a number, and cut the rest. I tried it for a month and replies doubled from 6 to 12 per post.";
const POSTGRES =
  "Last Tuesday our Postgres replica fell 40 minutes behind during a billing run. The cause was one unindexed join that a new report added. We added the index, lag dropped to under 2 seconds.";

test("drops summaries that changed a platform or metric (seen on staging)", () => {
  assert.equal(keepsPostFacts("I tweeted about engagement advice and went from six views to twelve.", REPLIES), false);
  assert.equal(keepsPostFacts("I posted simpler updates for a month and went from six comments to twelve.", REPLIES), false);
});

test("keeps summaries that kept the facts (seen on staging)", () => {
  assert.equal(keepsPostFacts("I added a number to my posts and got twelve replies instead of six.", REPLIES), true);
  assert.equal(keepsPostFacts("I stopped writing boring posts and now twelve people instead of six respond.", REPLIES), true);
  assert.equal(keepsPostFacts("We forgot an index, fixed it, and the database stopped lagging.", POSTGRES), true);
  assert.equal(keepsPostFacts("We fixed a slow billing report by adding a missing database index.", POSTGRES), true);
});

test("numbers must exist in the post, as digits or words", () => {
  assert.equal(keepsPostFacts("Lag went from 40 minutes to 2 seconds.", POSTGRES), true);
  assert.equal(keepsPostFacts("Lag went from forty minutes to two seconds.", POSTGRES), true);
  assert.equal(keepsPostFacts("Lag went from 45 minutes to 2 seconds.", POSTGRES), false);
  assert.equal(keepsPostFacts("We lost a 4 lakh deal.", "We lost a Rs 4 lakh deal in March."), true);
  assert.equal(keepsPostFacts("We lost a 5 lakh deal.", "We lost a Rs 4 lakh deal in March."), false);
});

test("a platform the post names may be named in any form", () => {
  assert.equal(keepsPostFacts("I tweeted twice.", "Two tweets, that's all I wrote."), true);
  assert.equal(keepsPostFacts("I posted it on X.", "Wrote this on LinkedIn."), false);
});

test("a dropped summary leaves the rest of the roast untouched", () => {
  const roast = { headline: "h", lines: ["a"], translation: "I tweeted six views." };
  assert.deepEqual(withFaithfulSummary(roast, REPLIES), { headline: "h", lines: ["a"], translation: "" });
});

test("the fact rule is in the roast prompt", () => {
  assert.ok(ROAST_SYSTEM_PROMPT.includes(ROAST_FACT_RULE));
});
