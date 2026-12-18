import type { NextRequest, NextResponse } from "next/server";
import { runSync } from "@/app/api/_shared/syncRoute";

export const runtime = "nodejs";
export const maxDuration = 10;
export const dynamic = "force-dynamic";

type Context = { params: { kind: string } };

/** GET /api/sync/<vault|voice>?person=<id>: the signed-in user's saved copy, or { blob: null }. */
export function GET(request: NextRequest, { params }: Context): Promise<NextResponse> {
  return runSync(request, { kind: params.kind, person: request.nextUrl.searchParams.get("person") });
}

/** PUT /api/sync/<kind>?person=<id> with { version: number | null, body: object }. 409 when the stored version moved on. */
export function PUT(request: NextRequest, { params }: Context): Promise<NextResponse> {
  return runSync(request, { kind: params.kind, person: request.nextUrl.searchParams.get("person") });
}
