import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("the desk screen starts at the same width in Tailwind and in useDesk", () => {
  const read = (file: string): string => readFileSync(join(import.meta.dirname, file), "utf8");
  const css = /desk: "(\d+px)"/.exec(read("../../tailwind.config.ts"))?.[1];
  const js = /min-width: (\d+px)/.exec(read("useDesk.ts"))?.[1];
  assert.ok(css);
  assert.equal(js, css);
});
