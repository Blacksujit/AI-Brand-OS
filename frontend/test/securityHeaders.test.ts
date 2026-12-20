import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

// next.config.js is CommonJS and reads CONTEXT when it loads, so each case loads a fresh copy.
const require = createRequire(import.meta.url);

type HeaderRule = { source: string; headers: { key: string; value: string }[] };

async function headersFor(context: string): Promise<Map<string, string>> {
  const previous = process.env.CONTEXT;
  process.env.CONTEXT = context;
  try {
    for (const id of Object.keys(require.cache)) {
      if (/next\.config\.js$|securityHeaders\.js$/.test(id)) delete require.cache[id];
    }
    const config = require("../next.config.js") as { headers: () => Promise<HeaderRule[]> };
    const rules = await config.headers();
    const all = rules.filter((rule) => rule.source === "/:path*").flatMap((rule) => rule.headers);
    return new Map(all.map((h) => [h.key.toLowerCase(), h.value]));
  } finally {
    if (previous === undefined) delete process.env.CONTEXT;
    else process.env.CONTEXT = previous;
  }
}

for (const context of ["production", "branch-deploy"]) {
  test(`every page gets the security headers (${context})`, async () => {
    const headers = await headersFor(context);
    assert.equal(headers.get("x-frame-options"), "DENY");
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.match(headers.get("permissions-policy") ?? "", /camera=\(\)/);
    assert.match(headers.get("permissions-policy") ?? "", /microphone=\(\)/);
    assert.match(headers.get("permissions-policy") ?? "", /geolocation=\(\)/);
    // Report-only first (spec 035 S4): nothing is blocked until a clean day of reports.
    assert.equal(headers.has("content-security-policy"), false);
    const csp = headers.get("content-security-policy-report-only") ?? "";
    for (const directive of [
      "default-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "report-uri /api/csp-report",
    ]) {
      assert.ok(csp.includes(directive), `CSP is missing "${directive}": ${csp}`);
    }
  });

  test(`Cloudflare Web Analytics can load and report, nothing wider (${context})`, async () => {
    const csp = (await headersFor(context)).get("content-security-policy-report-only") ?? "";
    const directive = (name: string) =>
      csp.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name} `)) ?? "";
    assert.equal(directive("script-src"), "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com");
    assert.equal(directive("connect-src"), "connect-src 'self' https://cloudflareinsights.com");
  });
}

test("only staging is marked noindex", async () => {
  assert.equal((await headersFor("production")).has("x-robots-tag"), false);
  assert.equal((await headersFor("branch-deploy")).get("x-robots-tag"), "noindex, nofollow");
});
