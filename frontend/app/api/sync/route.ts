import type { NextRequest, NextResponse } from "next/server";
import { runSync } from "@/app/api/_shared/syncRoute";

export const runtime = "nodejs";
export const maxDuration = 10;
export const dynamic = "force-dynamic";

/** DELETE /api/sync: everything the signed-in user stored, every person and kind ("delete everything"). */
export function DELETE(request: NextRequest): Promise<NextResponse> {
  return runSync(request, { kind: null, person: null });
}
