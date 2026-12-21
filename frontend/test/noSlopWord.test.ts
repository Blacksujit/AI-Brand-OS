/**
 * Spec 031 C4: no shown copy calls the reader's post "slop" or "sloppy".
 * Internal names (band key "slop", slopReport, comments) are allowed: only text a visitor can see is checked.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import * as redpenCopy from "@/features/redpen/copy";
import * as offerContent from "@/features/offer/content";
import * as shareCopy from "@/lib/roast/share";
import * as roastPrompts from "@/lib/prompts/roast";
import { scoreBand } from "@/lib/roast/band";

const BANNED = /\bslop(py)?\b/i;

/** Functions whose arguments are not (score, headline). */
const SAMPLE_ARGS = new Map<unknown, unknown[]>([
  [roastPrompts.buildRoastUserPrompt, ["Sample post", ["Stock phrases"]]],
  [shareCopy.fixShareText, [72, 12, ["thrilled to announce"]]],
]);

/** Every string reachable from a value. Functions are called with a sample score and headline; object keys are skipped. */
function shownStrings(value: unknown, path: string, out: Array<[string, string]>, seen = new Set<unknown>()): void {
  if (typeof value === "string") {
    out.push([path, value]);
    return;
  }
  if (typeof value === "function") {
    const args = SAMPLE_ARGS.get(value) ?? [42, "Sample headline"];
    shownStrings((value as (...args: unknown[]) => unknown)(...args), `${path}()`, out, seen);
    return;
  }
  if (value === null || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  for (const [key, child] of Object.entries(value)) shownStrings(child, `${path}.${key}`, out, seen);
}

/** The one place the word may appear: the prompt rule that forbids it. Never shown to visitors. */
const ALLOWED = [roastPrompts.ROAST_WORD_RULE];

function hits(strings: Array<[string, string]>): string[] {
  return strings
    .filter(([, text]) => BANNED.test(ALLOWED.reduce((rest, allowed) => rest.split(allowed).join(""), text)))
    .map(([path, text]) => `${path}: ${text}`);
}

test("the word rule is in the roast prompt, and is the only exemption", () => {
  assert.ok(roastPrompts.ROAST_SYSTEM_PROMPT.includes(roastPrompts.ROAST_WORD_RULE));
  assert.deepEqual(hits([["sample", `${roastPrompts.ROAST_WORD_RULE} Certified slop.`]]), [
    `sample: ${roastPrompts.ROAST_WORD_RULE} Certified slop.`,
  ]);
});

test("copy modules never say slop or sloppy", () => {
  const strings: Array<[string, string]> = [];
  shownStrings(redpenCopy, "redpen/copy", strings);
  shownStrings(offerContent, "offer/content", strings);
  shownStrings(shareCopy, "roast/share", strings);
  shownStrings(roastPrompts, "prompts/roast", strings);
  const bandTitles = new Set<string>();
  for (let score = 0; score <= 100; score += 1) bandTitles.add(scoreBand(score).title);
  shownStrings([...bandTitles], "band titles", strings);
  assert.deepEqual(hits(strings), []);
});

/** Pages and components with inline copy. Comments are removed first: they are not shown. */
const INLINE_FILES = [
  "app/api/og/route.tsx",
  "app/r/page.tsx",
  "app/layout.tsx",
  "app/legal/terms/page.tsx",
  "features/roast/components/PenScore.tsx",
  "features/roast/components/ShareBar.tsx",
] as const;

function withoutComments(source: string): string {
  // Block comments keep their newlines, so reported line numbers match the file.
  return source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, "")).replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
}

test("inline page copy never says slop or sloppy", () => {
  const root = new URL("../", import.meta.url);
  const found: string[] = [];
  for (const file of INLINE_FILES) {
    const lines = withoutComments(readFileSync(fileURLToPath(new URL(file, root)), "utf8")).split("\n");
    lines.forEach((line, i) => {
      if (BANNED.test(line)) found.push(`${file}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(found, []);
});
