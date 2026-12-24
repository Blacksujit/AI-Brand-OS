import { test } from "node:test";
import assert from "node:assert/strict";
import { brandHref, headerItems, writeHref } from "@/features/auth/headerItems";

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

test("signed in, app pages carry the same links as journey pages", () => {
  assert.deepEqual(headerItems("app", true, false), ["home", "write", "facts", "account"]);
  assert.deepEqual(headerItems("app", true, true), headerItems("journey", true, true));
});

test("journey pages carry the three tabs, and none of them signed out", () => {
  assert.deepEqual(headerItems("journey", true, false), ["home", "write", "facts", "account"]);
  assert.deepEqual(headerItems("journey", false, false), ["pricing", "signIn"]);
});

// The journey header has no room for them, so the menu is the only way there.
test("the account menu leads to the Monday brief and to pricing", async () => {
  const { readFile } = await import("node:fs/promises");
  const menu = await readFile(new URL("./components/AccountMenu.tsx", import.meta.url), "utf8");
  assert.match(menu, /href="\/brief"/);
  assert.match(menu, /href="\/pricing"/);
});

test("app pages signed out or not yet known show Pricing and Sign in", () => {
  assert.deepEqual(headerItems("app", false, false), ["pricing", "signIn"]);
  assert.deepEqual(headerItems("app", null, true), ["waitlist", "pricing", "signIn"]);
});

// Ledger entry 1 regressed once: /try reused the landing header and lost the workspace tabs (#124).
// Page components can't render under node:test, so check which header each page asks for.
test("/ asks for the landing header and /try for the journey header", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), "utf8");
  assert.match(await read("../../app/try/page.tsx"), /<OfferPage place="journey" \/>/);
  assert.match(await read("../../app/page.tsx"), /<OfferPage \/>/);
});

// Founder, 2026-12-23: "Open the editor" on the account page dropped people on /try, out of their workspace.
test("the account page leads back to the workspace, not the bare editor", async () => {
  const { readFile } = await import("node:fs/promises");
  const page = await readFile(new URL("../../app/account/page.tsx", import.meta.url), "utf8");
  assert.match(page, /href="\/home"/);
  assert.doesNotMatch(page, /href="\/try"/);
});

test("after Pro is on, a signed-in buyer writes at their desk; signed out they start on /try", () => {
  assert.equal(writeHref(true), "/write");
  assert.equal(writeHref(false), "/try");
  assert.equal(writeHref(null), "/try");
});
