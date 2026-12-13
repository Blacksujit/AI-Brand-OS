import assert from "node:assert/strict";
import { test } from "node:test";
import { handleWaitlist, WAITLIST_COPY, type WaitlistDeps } from "@/lib/waitlist/handler";
import { WaitlistStoreError, type WaitlistEntry } from "@/lib/waitlist/store";

function setup(overrides: Partial<WaitlistDeps> = {}) {
  const added: WaitlistEntry[] = [];
  const logs: string[] = [];
  const deps: WaitlistDeps = {
    store: { add: async (entry) => void added.push(entry) },
    allow: async () => true,
    log: (line) => void logs.push(line),
    ...overrides,
  };
  return { deps, added, logs };
}
const send = (body: unknown) => JSON.stringify(body);

test("a valid email is stored lowercased with its note", async () => {
  const { deps, added } = setup();
  const result = await handleWaitlist(send({ email: " Ana@X.com ", note: "pricing posts" }), "1.2.3.4", deps);
  assert.deepEqual(result, { status: 200, body: { ok: true } });
  assert.deepEqual(added, [{ email: "ana@x.com", note: "pricing posts" }]);
});

test("a ref tag is stored as the source, and a missing or bad one is left out", async () => {
  const { deps, added } = setup();
  await handleWaitlist(send({ email: "a@x.com", ref: " LI-Post-1 " }), "ip", deps);
  await handleWaitlist(send({ email: "b@x.com" }), "ip", deps);
  const bad = await handleWaitlist(send({ email: "c@x.com", ref: "<script>alert(1)</script>" }), "ip", deps);
  await handleWaitlist(send({ email: "d@x.com", ref: "x".repeat(33) }), "ip", deps);
  assert.equal(bad.status, 200);
  assert.deepEqual(added, [
    { email: "a@x.com", note: null, source: "li-post-1" },
    { email: "b@x.com", note: null },
    { email: "c@x.com", note: null },
    { email: "d@x.com", note: null },
  ]);
});

test("the same email twice gets the same answer", async () => {
  const { deps } = setup();
  const first = await handleWaitlist(send({ email: "a@x.com" }), "ip", deps);
  const second = await handleWaitlist(send({ email: "a@x.com" }), "ip", deps);
  assert.deepEqual(first, second);
});

test("a filled honeypot looks like success and stores nothing", async () => {
  const { deps, added } = setup();
  const result = await handleWaitlist(send({ email: "bot@x.com", website: "http://spam" }), "ip", deps);
  assert.equal(result.status, 200);
  assert.equal(added.length, 0);
});

test("invalid email, long email, long note and bad JSON are 400 and store nothing", async () => {
  const { deps, added } = setup();
  assert.equal((await handleWaitlist(send({ email: "nope" }), "ip", deps)).body.message, WAITLIST_COPY.invalid);
  assert.equal((await handleWaitlist(send({ email: `${"a".repeat(260)}@x.com` }), "ip", deps)).body.message, WAITLIST_COPY.tooLong);
  assert.equal((await handleWaitlist(send({ email: "a@x.com", note: "x".repeat(201) }), "ip", deps)).body.message, WAITLIST_COPY.note);
  assert.equal((await handleWaitlist("not json", "ip", deps)).status, 400);
  assert.equal((await handleWaitlist("x".repeat(2_001), "ip", deps)).status, 400);
  assert.equal(added.length, 0);
});

test("a visitor over the allowance gets 429 and nothing is stored", async () => {
  const { deps, added } = setup({ allow: async () => false });
  const result = await handleWaitlist(send({ email: "a@x.com" }), "ip", deps);
  assert.equal(result.status, 429);
  assert.equal(added.length, 0);
});

test("without settings the answer is 503, never a fake success", async () => {
  const { deps, logs } = setup({ store: null });
  const result = await handleWaitlist(send({ email: "a@x.com" }), "ip", deps);
  assert.equal(result.status, 503);
  assert.match(logs.join(), /not configured/);
});

test("a store failure is 503 and the log carries no email, note or ip", async () => {
  const { deps, logs } = setup({
    store: { add: async () => { throw new WaitlistStoreError("timed out"); } },
  });
  const result = await handleWaitlist(send({ email: "secret@x.com", note: "private note" }), "9.9.9.9", deps);
  assert.equal(result.status, 503);
  const text = logs.join("\n") + JSON.stringify(result);
  for (const leak of ["secret@x.com", "private note", "9.9.9.9"]) assert.ok(!text.includes(leak), leak);
});

test("a success log carries no personal data either", async () => {
  const { deps, logs } = setup();
  await handleWaitlist(send({ email: "secret@x.com", note: "private note" }), "9.9.9.9", deps);
  for (const leak of ["secret@x.com", "private note", "9.9.9.9"]) assert.ok(!logs.join().includes(leak), leak);
});
