import { NextResponse, type NextRequest } from "next/server";
import { CSP_REPORT_MAX_BYTES, summarizeCspReports } from "@/lib/http/cspReport";

export const runtime = "nodejs";
export const maxDuration = 5;

/**
 * Browsers post what the report-only CSP would have blocked. We log a few short lines per request and always
 * answer 204, so a bad or hostile body learns nothing and costs one bounded log write.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const done = () => new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > CSP_REPORT_MAX_BYTES) return done();
  let body = "";
  try {
    body = await request.text();
  } catch {
    return done();
  }
  for (const line of summarizeCspReports(body)) {
    console.warn("[csp]", line.directive, line.blocked, line.page);
  }
  return done();
}
