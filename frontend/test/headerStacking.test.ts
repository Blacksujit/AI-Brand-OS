// The account menu lives inside the header. If <main> stacks level with or above it, the page draws over the open
// menu and takes the click meant for Sign out (2026-12-22).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const layer = (file: string, tag: string): number => {
  const source = readFileSync(new URL(`../features/offer/components/${file}`, import.meta.url), "utf8");
  const found = new RegExp(`<${tag} className="[^"]*\\bz-(\\d+)`).exec(source);
  assert.ok(found, `${file}: <${tag}> has a z- class`);
  return Number(found[1]);
};

test("the header stacks above the page content", () => {
  assert.ok(layer("OfferHeader.tsx", "header") > layer("OfferShell.tsx", "main"));
});
