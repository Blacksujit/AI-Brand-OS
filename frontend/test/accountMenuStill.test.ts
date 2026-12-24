// Account details load after the menu can be opened. If they add height, every item drops and a click meant for
// "Monday brief" lands on "Account and sync" (staging, 2026-12-24).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../features/auth/components/AccountMenu.tsx", import.meta.url), "utf8");
const panel = source.slice(source.indexOf("id={panelId}"), source.indexOf("<ul"));

test("nothing above the menu items appears only once the account has loaded", () => {
  assert.ok(panel.length > 0, "found the part of the panel above the items");
  assert.doesNotMatch(panel, /\?\s*\(|&&\s*[(<]/);
});

test("the email and plan lines keep one fixed height, loaded or not", () => {
  const lines = [...panel.matchAll(/<p className="([^"]*)"/g)].map((match) => match[1].split(" "));
  assert.equal(lines.length, 2);
  for (const classes of lines) assert.ok(classes.includes("h-5") && classes.includes("truncate"), classes.join(" "));
});
