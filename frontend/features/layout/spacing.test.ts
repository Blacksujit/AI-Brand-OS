// Every file on the shared layout keeps to one spacing scale: 4 8 12 16 24 32 48 72 (DESIGN.md "Layout").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const ALLOWED = new Set(["0", "1", "2", "3", "4", "6", "8", "12", "[72px]", "auto"]);
const SPACING = /(?<![\w-])-?(?:gap|space|[mp])(?:[trblxyse]|-[xy])?-(\[[^\]]+\]|\d[\w.]*|px|auto)/g;

function offScale(source: string): string[] {
  return [...source.matchAll(SPACING)].filter(([, value]) => !ALLOWED.has(value ?? "")).map(([name]) => name);
}

/** Files in features/layout, and any component that imports from it. */
function layoutFiles(): string[] {
  return ["app", "features"]
    .flatMap((dir) => readdirSync(join(root, dir), { recursive: true, encoding: "utf8" }).map((file) => join(dir, file)))
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith(".test.ts"))
    .filter((file) => /features[\\/]layout[\\/]/.test(file) || readFileSync(join(root, file), "utf8").includes('"@/features/layout/'));
}

test("the check catches values off the scale and lets the scale through", () => {
  assert.deepEqual(offScale('"mt-5 sm:px-[18px] -mt-10 gap-x-7 space-y-2.5"'), ["mt-5", "px-[18px]", "-mt-10", "gap-x-7", "space-y-2.5"]);
  assert.deepEqual(offScale('"mt-6 md:p-4 gap-3 pb-[72px] mx-auto min-h-[44px] max-w-5xl"'), []);
});

test("journey screens use only the spacing scale", () => {
  const files = layoutFiles();
  assert.ok(files.length >= 3, "the layout files were not found");
  for (const file of files) assert.deepEqual(offScale(readFileSync(join(root, file), "utf8")), [], file);
});
