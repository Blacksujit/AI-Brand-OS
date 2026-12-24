import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "./zod.ts";

test("zod never builds code from strings, so the page needs no 'unsafe-eval' in its CSP", () => {
  // Zod probes with Function("") when an object schema is built unless jitless is set; that probe
  // shows up as a CSP report on every page view.
  assert.equal(z.config().jitless, true);
  const schema = z.object({ name: z.string(), count: z.number().int() });
  assert.deepEqual(schema.parse({ name: "a", count: 2 }), { name: "a", count: 2 });
  assert.equal(schema.safeParse({ name: 1 }).success, false);
});
