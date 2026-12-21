import { test } from "node:test";
import assert from "node:assert/strict";
import { headerItems } from "@/features/auth/headerItems";

test("landing page shows only Pricing and Sign in, even when signed in", () => {
  assert.deepEqual(headerItems("landing", true, false), ["pricing", "signIn"]);
  assert.deepEqual(headerItems("landing", false, false), ["pricing", "signIn"]);
  assert.deepEqual(headerItems("landing", null, false), ["pricing", "signIn"]);
});

test("landing page keeps the waitlist link when the waitlist is on", () => {
  assert.deepEqual(headerItems("landing", true, true), ["waitlist", "pricing", "signIn"]);
});

test("app pages show the workspace tabs and account menu when signed in", () => {
  assert.deepEqual(headerItems("app", true, false), ["workspace", "brief", "pricing", "account"]);
});

test("app pages signed out or not yet known show Pricing and Sign in", () => {
  assert.deepEqual(headerItems("app", false, false), ["pricing", "signIn"]);
  assert.deepEqual(headerItems("app", null, true), ["waitlist", "pricing", "signIn"]);
});
