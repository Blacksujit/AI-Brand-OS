// Run: node --import ./test/alias.mjs --test lib/quota/fallbackStore.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryQuotaStore, type QuotaStore } from "../studio/quota.ts";
import { FallbackQuotaStore } from "./fallbackStore.ts";

const KEY = { id: "live:fix:abc", expiresAt: null };

function setup(primary: QuotaStore) {
  const backup = new MemoryQuotaStore();
  const lines: string[] = [];
  return { backup, lines, store: new FallbackQuotaStore(primary, backup, (line) => void lines.push(line)) };
}

const broken: QuotaStore = {
  add: async () => Promise.reject(new Error("Usage store: HTTP 500")),
  peek: async () => Promise.reject(new Error("Usage store: HTTP 500")),
};

test("peek reads the real store only: a memory count is per server, so it would be a made-up number", async () => {
  const primary = new MemoryQuotaStore();
  await primary.add(KEY);
  assert.equal(await setup(primary).store.peek(KEY), 1);
  const { store, backup, lines } = setup(broken);
  await backup.add(KEY);
  await assert.rejects(store.peek(KEY), /HTTP 500/);
  assert.equal(lines.length, 1);
  assert.doesNotMatch(lines[0] ?? "", /live:fix/);
});

test("a working store counts alone and logs nothing", async () => {
  const primary = new MemoryQuotaStore();
  const { store, backup, lines } = setup(primary);
  assert.equal((await store.add(KEY)).count, 1);
  assert.equal((await store.add(KEY)).count, 2);
  assert.equal((await backup.add(KEY)).count, 1);
  assert.deepEqual(lines, []);
});

test("a failing store: memory counts, with one log line each time and no key in it", async () => {
  const { store, lines } = setup(broken);
  assert.equal((await store.add(KEY)).count, 1);
  assert.equal((await store.add(KEY)).count, 2);
  assert.equal(lines.length, 2);
  assert.match(lines[0] ?? "", /HTTP 500/);
  assert.ok(!lines.join().includes(KEY.id));
});

test("a use is given back to the store that counted it", async () => {
  let down = false;
  const inner = new MemoryQuotaStore();
  const { store, backup } = setup({ add: async (key) => (down ? broken.add(key) : inner.add(key)) });
  const first = await store.add(KEY);
  down = true;
  const second = await store.add(KEY);
  await first.undo();
  assert.equal((await inner.add(KEY)).count, 1);
  assert.equal((await backup.add(KEY)).count, 2);
  await second.undo();
  assert.equal((await backup.add(KEY)).count, 2);
});

test("a use that can't be given back is logged, not thrown", async () => {
  const { store, lines } = setup({ add: async () => ({ count: 1, undo: async () => Promise.reject(new Error("Usage store: timed out")) }) });
  await (await store.add(KEY)).undo();
  assert.equal(lines.length, 1);
  assert.match(lines[0] ?? "", /timed out/);
});
