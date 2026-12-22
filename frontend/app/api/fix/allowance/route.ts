import { NextResponse, type NextRequest } from "next/server";
import { FREE_REWRITES, fixQuota } from "@/app/api/_shared/fixQuota";
import { CODE_CHECK_UNAVAILABLE, CodeCheckUnavailableError } from "@/lib/access/gumroad";
import { authEnv, supabaseFor, verifiedUserId, type AuthSession } from "@/app/api/_shared/authServer";
import { fixAllowanceRequestSchema, type FixAllowanceResponse, type FixErrorResponse } from "@/lib/fix/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AllowanceReply = NextResponse<FixAllowanceResponse | FixErrorResponse>;

const NO_STORE = { "cache-control": "no-store" };

function reply(status: number, body: FixAllowanceResponse | FixErrorResponse): AllowanceReply {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/**
 * How many rewrites are left, read from the same counter the rewrite route uses (spec 036 S1).
 * Never takes a use and never calls a model. POST so a Pro code rides in the body, not the URL.
 */
export async function POST(request: NextRequest): Promise<AllowanceReply> {
  const env = authEnv();
  const session = env ? supabaseFor(request, env) : null;
  const response = await allowance(request, session);
  return session ? session.apply(response) : response;
}

async function allowance(request: NextRequest, session: AuthSession | null): Promise<AllowanceReply> {
  const parsed = fixAllowanceRequestSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return reply(400, { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid request." });
  }
  const accessCode = parsed.data.accessCode || undefined;

  try {
    if (accessCode) {
      const { status, expiresOn } = await fixQuota.lookupCode(accessCode);
      if (status === "unknown") {
        return reply(400, { error: "code", reason: "unknown", message: "That access code isn't valid. Copy it again from Gumroad or the email we sent you." });
      }
      if (status === "expired") return reply(200, { plan: "expired" });
      // Pro counts per code, so the address passed here is never used.
      const { remaining, limit } = await fixQuota.remaining("", accessCode);
      return reply(200, { plan: "pro", remaining, limit, expiresOn });
    }

    if (!session) {
      return reply(503, { error: "unavailable", message: "Sign-in is offline right now. Try again soon." });
    }
    const id = await verifiedUserId(session);
    if (!id) {
      return reply(401, { error: "signin", message: `Sign in with Google to get ${FREE_REWRITES} free rewrites.` });
    }
    const { remaining, limit } = await fixQuota.remaining(`user:${id}`, undefined);
    return reply(200, { plan: "free", remaining, limit });
  } catch (error: unknown) {
    console.error(`[fix/allowance] count unreadable: ${error instanceof Error ? error.message : "unknown"}`);
    if (error instanceof CodeCheckUnavailableError) {
      return reply(503, { error: "unavailable", message: CODE_CHECK_UNAVAILABLE });
    }
    return reply(503, { error: "unavailable", message: "We couldn't read your count just now. Try again in a minute." });
  }
}
