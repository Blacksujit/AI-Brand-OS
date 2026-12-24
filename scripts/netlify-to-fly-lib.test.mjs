import { test } from "node:test";
import assert from "node:assert/strict";
import { REQUIRED, fillHidden, importLine, plan, stageProblem, tokenIn, valueFor } from "./netlify-to-fly-lib.mjs";

const variable = (key, values, is_secret = false) => ({ key, is_secret, values });

test("staging never gets the production value", () => {
  const both = variable("A", [{ context: "production", value: "live" }, { context: "branch-deploy", value: "test" }]);
  assert.equal(valueFor(both, "staging").value, "test");
  assert.equal(valueFor(both, "production").value, "live");
  assert.equal(valueFor(variable("A", [{ context: "production", value: "live" }]), "staging"), null);
});

test("the staging branch's own value wins, another branch's is ignored", () => {
  const values = [
    { context: "all", value: "all" },
    { context: "branch", context_parameter: "other", value: "other" },
  ];
  assert.equal(valueFor(variable("A", values), "staging").value, "all");
  values.push({ context: "branch", context_parameter: "staging", value: "mine" });
  assert.equal(valueFor(variable("A", values), "staging").value, "mine");
});

test("values Netlify hides are reported, never copied as asterisks or blanks", () => {
  const result = plan(
    [
      variable("GEMINI_API_KEY", [{ context: "all", value: "****************abcd" }], true),
      variable("GROQ_API_KEY", [{ context: "all", value: "" }], true),
      variable("SUPABASE_URL", [{ context: "all", value: "https://x.test" }]),
      variable("SOMETHING_ELSE", [{ context: "all", value: "x" }]),
    ],
    "staging",
  );
  assert.deepEqual(result.hidden, ["GEMINI_API_KEY", "GROQ_API_KEY"]);
  assert.deepEqual(result.copy.map((c) => c.name), ["SUPABASE_URL"]);
  assert.equal(result.missing.length, REQUIRED.length - 3);
});

test("a value cannot break out of its line", () => {
  assert.equal(importLine("A", 'pa#ss "x"'), `A='pa#ss "x"'`);
  assert.equal(importLine("A", "it's"), `A="it's"`);
  assert.equal(importLine("A", "x\nB=y"), null);
  assert.equal(importLine("A", `it's "x"`), null);
});

test("secrets must match the stage the app is built with", () => {
  assert.equal(stageProblem("staging", 'CONTEXT = "staging"'), null);
  assert.match(stageProblem("production", 'CONTEXT = "staging"'), /builds staging/);
  assert.match(stageProblem("staging", '  CONTEXT = "production"'), /builds production/);
  assert.match(stageProblem("prod", ""), /Unknown stage/);
});

test("hidden values are filled on staging only, and never replace what Fly has", () => {
  const planned = plan(
    [
      variable("SUPABASE_URL", [{ context: "all", value: "https://x.test" }]),
      ...["SUPABASE_SERVICE_ROLE_KEY", "GEMINI_API_KEY", "QUOTA_HASH_SECRET", "INVITE_CODES"].map((key) => variable(key, [{ context: "all", value: "" }], true)),
    ],
    "staging",
  );
  const local = { SUPABASE_URL: "https://x.test", SUPABASE_SERVICE_ROLE_KEY: "role", GEMINI_API_KEY: "gem" };
  const fill = (over) => fillHidden(planned, { stage: "staging", local, onFly: new Set(), random: () => "rnd", ...over });
  const names = (result) => result.copy.map((c) => c.name);

  assert.deepEqual(names(fill()), ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "GEMINI_API_KEY", "QUOTA_HASH_SECRET"]);
  assert.deepEqual(fill().hidden, ["INVITE_CODES"]);
  assert.deepEqual(names(fill({ stage: "production" })), ["SUPABASE_URL"]);
  assert.deepEqual(fill({ onFly: new Set(["QUOTA_HASH_SECRET"]) }).kept, ["QUOTA_HASH_SECRET"]);
  // Live: Fly may still hold the test copy's random value, so it is never called done.
  const live = fill({ stage: "production", onFly: new Set(["QUOTA_HASH_SECRET", "GEMINI_API_KEY"]) });
  assert.deepEqual([live.check, live.kept], [["QUOTA_HASH_SECRET"], ["GEMINI_API_KEY"]]);
  // A key for another Supabase project is not used.
  assert.ok(fill({ local: { ...local, SUPABASE_URL: "https://other.test" } }).hidden.includes("SUPABASE_SERVICE_ROLE_KEY"));
});

test("only a token is taken from the clipboard", () => {
  const token = "AbC1".repeat(10);
  assert.equal(tokenIn("A_TOKEN", ` ${token}\r\n`), token);
  assert.equal(tokenIn("A_TOKEN", `A_URL="https://x.test"\nA_TOKEN="${token}"`), token);
  for (const other of ["", "https://example.test/a/long/address/1234567", "node scripts/fly-secret-paste.mjs A_TOKEN", "UPSTASH_REDIS_REST_TOKEN", `B_TOKEN="${token}"`]) {
    assert.equal(tokenIn("A_TOKEN", other), null, other);
  }
});
