import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");

/** The test files `npm test` names. Node skips a missing path without failing, so a typo would hide a whole file. */
function listedTestFiles(): string[] {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { scripts: { test: string } };
  return pkg.scripts.test.split(/\s+/).filter((part) => part.endsWith(".ts") || part.endsWith(".mjs"));
}

test("every file in the npm test list exists and is a test file", () => {
  const files = listedTestFiles().filter((file) => file !== "./test/alias.mjs");
  assert.ok(files.length > 50, `only ${files.length} test files found: the list was not read`);
  for (const file of files) {
    assert.match(file, /\.test\.(ts|mjs)$/, `"${file}" is not a test file name (two paths glued together?)`);
    assert.ok(existsSync(join(root, file)), `"${file}" is in the npm test list but does not exist`);
  }
});

test("no test file is listed twice", () => {
  const files = listedTestFiles();
  assert.deepEqual(
    files.filter((file, i) => files.indexOf(file) !== i),
    [],
  );
});
