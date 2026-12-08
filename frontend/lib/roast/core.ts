/**
 * Pure roast logic: parse model output, and build a deterministic roast when the model is unavailable.
 * No value imports (copy is injected) so node:test can run it directly.
 */
import type { GenericnessReport } from "@/lib/voice/genericness";
import type { Roast } from "@/lib/roast/schema";
import type { BandKey } from "@/lib/roast/band";

export const ROAST_TEXT_LIMITS = { headline: 90, line: 160, translation: 140, lines: 3 } as const;

export class RoastParseError extends Error {}

function clip(value: string, max: number): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

/** Pulls the roast JSON out of model output (tolerates ```json fences) and enforces length limits. */
export function parseRoast(raw: string): Roast {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) throw new RoastParseError("No JSON object in model output");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new RoastParseError("Model output was not valid JSON");
  }
  const { headline, lines, translation } = (parsed ?? {}) as Record<string, unknown>;
  if (typeof headline !== "string" || !headline.trim()) throw new RoastParseError("Missing headline");
  if (typeof translation !== "string" || !translation.trim()) throw new RoastParseError("Missing translation");
  if (!Array.isArray(lines)) throw new RoastParseError("Missing lines");
  const cleanLines = lines
    .filter((line): line is string => typeof line === "string" && line.trim().length > 0)
    .slice(0, ROAST_TEXT_LIMITS.lines)
    .map((line) => clip(line, ROAST_TEXT_LIMITS.line));
  if (cleanLines.length === 0) throw new RoastParseError("No usable roast lines");
  return {
    headline: clip(headline, ROAST_TEXT_LIMITS.headline),
    lines: cleanLines,
    translation: clip(translation, ROAST_TEXT_LIMITS.translation),
  };
}

export interface FallbackCopy {
  lines: Readonly<Record<string, string>>;
  cleanLines: readonly string[];
  /** Used instead of the band's headline when no signal was found. */
  cleanHeadline: string;
  headlines: Readonly<Record<BandKey, string>>;
  translation: string;
}

/** Deterministic roast from detector signals. Never fails. */
export function fallbackRoast(report: GenericnessReport, band: BandKey, copy: FallbackCopy): Roast {
  const lines = [...report.signals]
    .sort((a, b) => b.points - a.points)
    .map((signal) => {
      const template = copy.lines[signal.label];
      if (!template) return null;
      const hits = signal.hits.slice(0, 3).map((hit) => `"${hit}"`).join(", ");
      return clip(template.replace("{hits}", hits || "several"), ROAST_TEXT_LIMITS.line);
    })
    .filter((line): line is string => line !== null);
  if (lines.length === 0) lines.push(...copy.cleanLines);
  return {
    headline: report.signals.length === 0 ? copy.cleanHeadline : copy.headlines[band],
    lines: lines.slice(0, ROAST_TEXT_LIMITS.lines),
    translation: copy.translation,
  };
}
