import assert from "node:assert/strict";
import { test } from "node:test";
import { joinWaitlist } from "@/lib/waitlist/client";

const input = { email: "a@x.com", note: "", website: "" };
const reply = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

test("ok:true is joined", async () => {
  assert.deepEqual(await joinWaitlist(input, reply(200, { ok: true })), { kind: "joined" });
});

test("a server message is passed on for 400, 429 and 503", async () => {
  for (const status of [400, 429, 503]) {
    assert.deepEqual(await joinWaitlist(input, reply(status, { error: "x", message: "Say it" })), { kind: "refused", message: "Say it" });
  }
});

test("a 200 without ok:true, an HTML error page and a network failure are never joined", async () => {
  assert.equal((await joinWaitlist(input, reply(200, { nope: 1 }))).kind, "refused");
  const html = (async () => new Response("<html>502</html>", { status: 502 })) as unknown as typeof fetch;
  assert.equal((await joinWaitlist(input, html)).kind, "refused");
  const down = (async () => { throw new TypeError("fetch failed"); }) as unknown as typeof fetch;
  assert.equal((await joinWaitlist(input, down)).kind, "refused");
});
