import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const toml = readFileSync(join(import.meta.dirname, "..", "netlify.toml"), "utf8").replaceAll("\r\n", "\n");

/** The [[redirects]] tables of netlify.toml, as raw key -> value text. */
function redirectRules(): Map<string, string>[] {
  return toml
    .split(/^\[\[redirects\]\]$/m)
    .slice(1)
    .map((block) => {
      const table = block.split(/^\[/m)[0];
      return new Map([...table.matchAll(/^\s*(\w+)\s*=\s*"?([^"\n]*)"?\s*$/gm)].map((m) => [m[1], m[2]]));
    });
}

test("the old Netlify address sends every path to the real site", () => {
  const rule = redirectRules().find((r) => r.get("from") === "https://plainspoke.netlify.app/*");
  assert.ok(rule, "no redirect for plainspoke.netlify.app");
  assert.equal(rule.get("to"), "https://plainspoke.sujit.top/:splat");
  assert.equal(rule.get("status"), "301");
  // Without force, Netlify serves the page that exists at that path instead of redirecting.
  assert.equal(rule.get("force"), "true");
});

test("no redirect can catch the real site, staging or a preview", () => {
  for (const rule of redirectRules()) {
    const from = rule.get("from") ?? "";
    assert.ok(from.startsWith("https://plainspoke.netlify.app/"), `"${from}" is not limited to the old address`);
  }
});
