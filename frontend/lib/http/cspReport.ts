/** Bodies bigger than this are not read: a real report is well under 2 KB. */
export const CSP_REPORT_MAX_BYTES = 8192;

const MAX_REPORTS = 5;
const MAX_FIELD = 64;

export type CspReportLine = { directive: string; blocked: string; page: string };

type Raw = Record<string, unknown>;

function isObject(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Control characters are dropped so a posted value cannot forge extra log lines. */
function text(value: unknown): string {
  // eslint-disable-next-line no-control-regex
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, MAX_FIELD) : "";
}

/** Only the origin of a blocked URL: paths and queries can carry tokens. Keywords (inline, eval, data) stay. */
function blockedOrigin(value: unknown): string {
  if (typeof value !== "string") return "";
  try {
    return new URL(value).origin.slice(0, MAX_FIELD);
  } catch {
    return text(value);
  }
}

/** Only the path of the page: its query can hold codes. */
function pagePath(value: unknown): string {
  if (typeof value !== "string") return "";
  try {
    return new URL(value).pathname.slice(0, MAX_FIELD);
  } catch {
    return "";
  }
}

function fromLegacy(report: Raw): CspReportLine {
  return {
    directive: text(report["effective-directive"] || report["violated-directive"]),
    blocked: blockedOrigin(report["blocked-uri"]),
    page: pagePath(report["document-uri"]),
  };
}

function fromReportingApi(body: Raw): CspReportLine {
  return {
    directive: text(body.effectiveDirective),
    blocked: blockedOrigin(body.blockedURL),
    page: pagePath(body.documentURL),
  };
}

/**
 * Turns a CSP report body (old report-uri JSON or a Reporting API list) into short, safe log lines.
 * Anyone can post here, so the result is bounded and keeps nothing that could carry a secret.
 */
export function summarizeCspReports(body: string): CspReportLine[] {
  if (!body || body.length > CSP_REPORT_MAX_BYTES) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return [];
  }
  if (Array.isArray(parsed)) {
    return parsed
      .filter((entry): entry is Raw => isObject(entry) && entry.type === "csp-violation" && isObject(entry.body))
      .slice(0, MAX_REPORTS)
      .map((entry) => fromReportingApi(entry.body as Raw));
  }
  if (isObject(parsed) && isObject(parsed["csp-report"])) return [fromLegacy(parsed["csp-report"])];
  return [];
}
