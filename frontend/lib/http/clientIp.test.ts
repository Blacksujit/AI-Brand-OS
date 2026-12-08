// Run: node --import ./test/alias.mjs --test lib/http/clientIp.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { clientIp } from "./clientIp.ts";

const SECRET = "edge-secret";
const ip = (headers: Record<string, string>, secret: string | undefined = SECRET) =>
  clientIp(new Request("https://example.test", { headers }), secret);

test("through our Cloudflare, the visitor is the address Cloudflare saw", () => {
  const headers = { "x-plainspoke-edge": SECRET, "cf-connecting-ip": "203.0.113.5", "x-nf-client-connection-ip": "172.64.0.1" };
  assert.equal(ip(headers), "203.0.113.5");
  assert.equal(ip({ ...headers, "x-forwarded-for": "1.1.1.1" }), "203.0.113.5");
});

test("without the right secret, made-up addresses are ignored", () => {
  const fake = { "x-forwarded-for": "1.1.1.1", "cf-connecting-ip": "1.1.1.1", "x-nf-client-connection-ip": "198.51.100.7" };
  assert.equal(ip(fake), "198.51.100.7");
  for (const wrong of ["edge-secreT", "edge", `${SECRET}-longer`, ""]) {
    assert.equal(ip({ ...fake, "x-plainspoke-edge": wrong }), "198.51.100.7", wrong);
  }
});

test("missing headers never fall back to x-forwarded-for", () => {
  assert.equal(ip({ "x-forwarded-for": "1.1.1.1" }), "unknown");
  assert.equal(ip({ "x-plainspoke-edge": SECRET, "x-nf-client-connection-ip": "172.64.0.1", "x-forwarded-for": "1.1.1.1" }), "172.64.0.1");
});

test("IPv6 visitors count per /64 network, however the address is written", () => {
  const seen = (address: string) => ip({ "x-nf-client-connection-ip": address });
  const home = seen("2001:db8:1:2:aaaa:bbbb:cccc:dddd");
  assert.equal(home, "2001:db8:1:2::/64");
  for (const same of ["2001:db8:1:2::1", "2001:0DB8:0001:0002:0:0:0:9", "2001:db8:1:2::192.0.2.1"]) assert.equal(seen(same), home, same);
  assert.notEqual(seen("2001:db8:1:3::1"), home);
  assert.equal(seen("2001:db8::1"), "2001:db8:0:0::/64");
  assert.equal(seen("::1"), "0:0:0:0::/64");
});

test("an IPv4 address inside IPv6 counts as that IPv4 address", () => {
  for (const mapped of ["::ffff:203.0.113.5", "::FFFF:cb00:7105", "0:0:0:0:0:ffff:203.0.113.5"]) {
    assert.equal(ip({ "x-nf-client-connection-ip": mapped }), "203.0.113.5", mapped);
  }
});

test("something that isn't an address is not used as one", () => {
  assert.equal(ip({ "x-nf-client-connection-ip": "not-an-address" }), "unknown");
});

test("without an edge secret nothing changes", () => {
  for (const secret of [undefined, "", "  "]) {
    const request = (headers: Record<string, string>) => clientIp(new Request("https://example.test", { headers }), secret);
    assert.equal(request({ "x-forwarded-for": " 203.0.113.5 , 10.0.0.1", "x-nf-client-connection-ip": "9.9.9.9" }), "203.0.113.5");
    assert.equal(request({ "x-forwarded-for": "2001:db8::1" }), "2001:db8::1");
    assert.equal(request({ "x-plainspoke-edge": "", "cf-connecting-ip": "1.1.1.1" }), "unknown");
  }
});
