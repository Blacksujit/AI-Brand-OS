// Every page keeps to one spacing scale: 4 8 12 16 24 32 48 72 (DESIGN.md "Layout").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const ALLOWED = new Set(["0", "1", "2", "3", "4", "6", "8", "12", "[72px]", "auto"]);
/** Room for something drawn by hand, not page spacing: the thread between two notes, the words that fall. */
const ART = new Set(["mt-[92px]", "pb-[136px]"]);
/** The old Studio and the shadcn parts it uses are not on the paper design. */
const OFF_DESIGN = /studio|components[\\/]ui[\\/]/;
const SPACING = /(?<![\w-])-?(?:gap|space|[mp])(?:[trblxyse]|-[xy])?-(\[[^\]]+\]|\d[\w.]*|px|auto)/g;

function offScale(source: string): string[] {
  return [...source.matchAll(SPACING)]
    .filter(([, value]) => !ALLOWED.has(value ?? "")).map(([name]) => name)
    .filter((name) => !ART.has(name));
}

/** Every page and component, and the shared class names. */
function layoutFiles(): string[] {
  return ["app", "components", "features"]
    .flatMap((dir) => readdirSync(join(root, dir), { recursive: true, encoding: "utf8" }).map((file) => join(dir, file)))
    .filter((file) => (file.endsWith(".tsx") || file.endsWith("styles.ts")) && !OFF_DESIGN.test(file));
}

test("the check catches values off the scale and lets the scale through", () => {
  assert.deepEqual(offScale('"mt-5 sm:px-[18px] -mt-10 gap-x-7 space-y-2.5"'), ["mt-5", "px-[18px]", "-mt-10", "gap-x-7", "space-y-2.5"]);
  assert.deepEqual(offScale('"mt-6 md:p-4 gap-3 pb-[72px] mx-auto min-h-[44px] max-w-5xl"'), []);
});

test("every page uses only the spacing scale", () => {
  const files = layoutFiles();
  assert.ok(files.length > 60, "the layout files were not found");
  for (const file of files) assert.deepEqual(offScale(readFileSync(join(root, file), "utf8")), [], file);
});

test("one centred column: no page sets its own width", () => {
  // The tab bar's links sit on the phone column without its side padding.
  const files = layoutFiles().filter((file) => !/features[\\/]layout[\\/]/.test(file));
  for (const file of files) {
    const own = readFileSync(join(root, file), "utf8").match(/mx-auto[^"`]*max-w-(?:\dxl|\[\d{3,}px\])|max-w-(?:\dxl|\[\d{3,}px\])[^"`]*mx-auto/g) ?? [];
    assert.deepEqual(own.filter((name) => !name.includes("max-w-[280px]")), [], `${file}: use JOURNEY_COLUMN`);
  }
});
