// Run: node --import ./test/alias.mjs --test lib/design/tokens.test.ts
// The paper palette as written in globals.css keeps readable contrast (spec 005 FR-001, FR-002).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

/** WCAG relative luminance of an OKLCH token (Björn Ottosson's matrices; out-of-range channels clipped). */
function luminance(name: string): number {
  const found = [...css.matchAll(new RegExp(`--${name}: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\);`, "g"))];
  assert.equal(found.length, 1, `--${name} is defined once, in OKLCH`);
  const [l = 0, chroma = 0, hue = 0] = found[0]!.slice(1).map(Number);
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (v: number): number => Math.min(1, Math.max(0, v));
  return (
    0.2126 * clip(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S) +
    0.7152 * clip(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S) +
    0.0722 * clip(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S)
  );
}

function contrast(one: string, two: string): number {
  const [dark, light] = [luminance(one), luminance(two)].sort((x, y) => x - y) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

test("ink, pencil and pen are readable as text on paper and on the sheet", () => {
  for (const text of ["ink", "pencil", "pen"]) {
    for (const surface of ["paper", "sheet"]) {
      const ratio = contrast(text, surface);
      assert.ok(ratio >= 4.5, `${text} on ${surface}: ${ratio.toFixed(2)}`);
    }
  }
  assert.ok(contrast("ink", "highlight") >= 4.5, "a marked phrase");
});
