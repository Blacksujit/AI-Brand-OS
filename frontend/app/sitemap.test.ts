// Run: node --import ./test/alias.mjs --test app/sitemap.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import robots from "./robots.ts";
import sitemap from "./sitemap.ts";

const paths = sitemap().map((entry) => new URL(entry.url).pathname);

test("every sitemap address is a real page that search engines may index", () => {
  assert.ok(paths.includes("/") && paths.includes("/try"));
  for (const path of paths) {
    const source = readFileSync(new URL(`.${path === "/" ? "" : path}/page.tsx`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /index: false/, path);
  }
});

test("robots.txt points to the sitemap", () => {
  assert.match(String(robots().sitemap), /^https?:\/\/[^/]+\/sitemap\.xml$/);
});

test("the share image is 1200x630, the size link previews expect", () => {
  const png = readFileSync(new URL("./opengraph-image.png", import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});
