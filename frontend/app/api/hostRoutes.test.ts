import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { SUPABASE_TEST_URL } from "../../test/fakeSupabase.ts";
import { clientIp } from "../../lib/http/clientIp.ts";
import { publicOrigin } from "../../lib/http/host.ts";

process.env.SUPABASE_URL = SUPABASE_TEST_URL;
process.env.SUPABASE_ANON_KEY = "anon-test-key";

const { GET: callback } = await import("../auth/callback/route.ts");
const { GET: google } = await import("./auth/google/route.ts");
const { POST: logout } = await import("./auth/logout/route.ts");
const { PUT: sync } = await import("./sync/[kind]/route.ts");

const SITE = "https://plainspoke.sujit.top";
/** A request as Next's own server presents it: nextUrl holds the listening address, Host the public one. */
const request = (path: string, init: { method?: string; body?: string; headers?: Record<string, string> } = {}) =>
  new NextRequest(`https://0.0.0.0:3000${path}`, { ...init, headers: { host: "plainspoke.sujit.top", ...init.headers } });

const fly = () => {
  process.env.FLY_APP_NAME = "plainspoke";
};
afterEach(() => {
  delete process.env.FLY_APP_NAME;
});

test("on Fly, sign-in and sign-out stay on the public address", async () => {
  fly();
  assert.equal((await callback(request("/auth/callback"))).headers.get("location"), `${SITE}/login?problem=failed`);
  assert.equal((await logout(request("/api/auth/logout", { method: "POST" }))).headers.get("location"), `${SITE}/try`);
  const toGoogle = new URL((await google(request("/api/auth/google"))).headers.get("location") ?? "");
  assert.equal(toGoogle.searchParams.get("redirect_to"), `${SITE}/auth/callback`);
});

test("on Fly, sync takes our own pages' writes and refuses other sites", async () => {
  fly();
  const write = (origin: string) =>
    sync(request("/api/sync/facts", { method: "PUT", body: "{}", headers: { origin } }), { params: { kind: "facts" } });
  assert.notEqual((await write(SITE)).status, 403);
  assert.equal((await write("https://evil.example")).status, 403);
  assert.equal((await write("null")).status, 403);
});

test("off Fly, or with an unusable Host, the request's own address is used", () => {
  assert.equal(publicOrigin(request("/")), "https://0.0.0.0:3000");
  fly();
  assert.equal(publicOrigin(request("/", { headers: { host: "bad host" } })), "https://0.0.0.0:3000");
});

test("on Fly, only Fly's own address header counts, with or without an edge secret", () => {
  fly();
  const fake = { "x-forwarded-for": "1.1.1.1", "cf-connecting-ip": "1.1.1.1", "x-nf-client-connection-ip": "1.1.1.1" };
  for (const secret of ["edge-secret", undefined]) {
    assert.equal(clientIp(request("/", { headers: { ...fake, "fly-client-ip": "198.51.100.7" } }), secret), "198.51.100.7");
    assert.equal(clientIp(request("/", { headers: fake }), secret), "unknown");
  }
  const viaCloudflare = { "x-plainspoke-edge": "edge-secret", "cf-connecting-ip": "203.0.113.5", "fly-client-ip": "172.64.0.1" };
  assert.equal(clientIp(request("/", { headers: viaCloudflare }), "edge-secret"), "203.0.113.5");
});

test("off Fly, a made-up Fly header is ignored", () => {
  const headers = { "fly-client-ip": "1.1.1.1", "x-nf-client-connection-ip": "198.51.100.7" };
  assert.equal(clientIp(request("/", { headers }), "edge-secret"), "198.51.100.7");
});
