// Run: node --import ./test/alias.mjs --test app/api/_shared/quotaStore.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createQuotaBackend } from "./quotaStore.ts";

const FULL = {
  UPSTASH_REDIS_REST_URL: "https://db.example.test",
  UPSTASH_REDIS_REST_TOKEN: "top-secret-token",
  QUOTA_NAMESPACE: "preview",
  QUOTA_HASH_SECRET: "hash-secret",
};
const NOW = new Date("2026-12-10T10:00:00Z");

function setup(env: Record<string, string | undefined>, stage: "production" | "staging" = "production") {
  const lines: string[] = [];
  const sent: string[] = [];
  const backend = createQuotaBackend(env, {
    stage,
    log: (line) => void lines.push(line),
    fetch: async (_url, init) => {
      sent.push(String(init?.body));
      return Response.json([{ result: 41 }, { result: 1 }]);
    },
  });
  return { backend, lines, sent };
}

test("with every setting, counts go to Upstash under the namespace and scope", async () => {
  const { backend, lines, sent } = setup(FULL);
  assert.equal((await backend.store.add(backend.keys("fix").daily("203.0.113.5", NOW))).count, 41);
  assert.match(sent[0] ?? "", /"INCR","preview:fix:[0-9a-f]{64}"/);
  assert.deepEqual(lines, []);
});

test("with no settings, counts stay in memory and nothing is logged", async () => {
  for (const env of [{}, { UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "  " }]) {
    const { backend, lines, sent } = setup(env);
    assert.equal((await backend.store.add(backend.keys("fix").daily("203.0.113.5", NOW))).count, 1);
    assert.deepEqual([lines, sent], [[], []]);
  }
});

test("with one setting missing, memory counts and the log names it, never a value", async () => {
  for (const missing of Object.keys(FULL)) {
    const { backend, lines, sent } = setup({ ...FULL, [missing]: " " });
    assert.equal((await backend.store.add(backend.keys("fix").daily("203.0.113.5", NOW))).count, 1);
    assert.deepEqual([lines.length, sent.length], [1, 0]);
    assert.ok(lines[0]?.includes(missing));
    for (const [name, value] of Object.entries(FULL)) {
      if (name !== missing) assert.ok(!lines[0]?.includes(name), name);
      assert.ok(!lines[0]?.includes(value), name);
    }
  }
});

test("pasted settings with spaces around them still work", async () => {
  const { backend, sent } = setup({ ...FULL, QUOTA_NAMESPACE: " preview\n" });
  await backend.store.add(backend.keys("roast").daily("203.0.113.5", NOW));
  assert.match(sent[0] ?? "", /"preview:roast:/);
});

test("staging counts under its own namespace; production keeps the configured one", async () => {
  const prod = setup(FULL, "production");
  const staging = setup(FULL, "staging");
  await prod.backend.store.add(prod.backend.keys("fix").daily("203.0.113.5", NOW));
  await staging.backend.store.add(staging.backend.keys("fix").daily("203.0.113.5", NOW));
  assert.match(prod.sent[0] ?? "", /"INCR","preview:fix:[0-9a-f]{64}"/);
  assert.match(staging.sent[0] ?? "", /"INCR","preview-staging:fix:[0-9a-f]{64}"/);
});
