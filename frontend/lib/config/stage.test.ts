import assert from "node:assert/strict";
import { test } from "node:test";
import { stageFromContext } from "@/lib/config/stage";

test("only Netlify's production context is production", () => {
  assert.equal(stageFromContext("production"), "production");
  assert.equal(stageFromContext(" production\n"), "production");
});

test("every other context, and a missing one, is staging", () => {
  for (const context of ["branch-deploy", "deploy-preview", "dev", "Production", "", "  ", undefined]) {
    assert.equal(stageFromContext(context), "staging", String(context));
  }
});
