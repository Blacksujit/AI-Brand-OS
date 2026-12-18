import type { NextRequest, NextResponse } from "next/server";
import { runSync } from "@/app/api/_shared/syncRoute";

export const runtime = "nodejs";
export const maxDuration = 10;
export const dynamic = "force-dynamic";

/** DELETE /api/sync: everything the signed-in user stored ("delete everything"). With ?person=<id>[&kind=<kind>]: only that person's data. */
export function DELETE(request: NextRequest): Promise<NextResponse> {
  const params = request.nextUrl.searchParams;
  return runSync(request, { kind: params.get("kind"), person: params.get("person") });
}
