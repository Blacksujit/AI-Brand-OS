import { test } from "node:test";
import assert from "node:assert/strict";
import { brandHref, headerItems } from "@/features/auth/headerItems";

test("landing page never carries the app tabs, and never says Sign in to someone signed in", () => {
  assert.deepEqual(headerItems("landing", true, false), ["pricing", "workspace"]);
  assert.deepEqual(headerItems("landing", false, false), ["pricing", "signIn"]);
  assert.deepEqual(headerItems("landing", null, false), ["pricing", "signIn"]);
});

test("landing page keeps the waitlist link when the waitlist is on", () => {
  assert.deepEqual(headerItems("landing", false, true), ["waitlist", "pricing", "signIn"]);
});

// Founder, 2026-12-23: clicking the name on /home opened the landing page, which looked like being signed out.
test("the brand name opens the workspace when signed in, the landing page otherwise", () => {
  assert.equal(brandHref(true), "/home");
  assert.equal(brandHref(false), "/");
  assert.equal(brandHref(null), "/");
});

test("app pages show the workspace tabs and account menu when signed in", () => {
  assert.deepEqual(headerItems("app", true, false), ["workspace", "brief", "pricing", "account"]);
});

test("app pages signed out or not yet known show Pricing and Sign in", () => {
  assert.deepEqual(headerItems("app", false, false), ["pricing", "signIn"]);
  assert.deepEqual(headerItems("app", null, true), ["waitlist", "pricing", "signIn"]);
});

// Ledger entry 1 regressed once: /try reused the landing header and lost the workspace tabs (#124).
// Page components can't render under node:test, so check which header each page asks for.
test("/ asks for the landing header and /try for the app header", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), "utf8");
  assert.match(await read("../../app/try/page.tsx"), /<OfferPage place="app" \/>/);
  assert.match(await read("../../app/page.tsx"), /<OfferPage \/>/);
});

// Founder, 2026-12-23: "Open the editor" on the account page dropped people on /try, out of their workspace.
test("the account page leads back to the workspace, not the bare editor", async () => {
  const { readFile } = await import("node:fs/promises");
  const page = await readFile(new URL("../../app/account/page.tsx", import.meta.url), "utf8");
  assert.match(page, /href="\/home"/);
  assert.doesNotMatch(page, /href="\/try"/);
});
