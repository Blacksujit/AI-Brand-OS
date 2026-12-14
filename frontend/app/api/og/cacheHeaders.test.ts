// Run: node --import ./test/alias.mjs --test app/api/og/cacheHeaders.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { OG_CACHE_HEADERS } from "./cacheHeaders.ts";

test("share-card cache is keyed on the c token", () => {
  assert.equal(OG_CACHE_HEADERS["netlify-vary"], "query=c");
});

test("share-card stays cacheable for a day", () => {
  assert.match(OG_CACHE_HEADERS["cache-control"], /max-age=86400/);
});
