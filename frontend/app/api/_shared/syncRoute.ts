import { NextResponse, type NextRequest } from "next/server";
import { createQuotaGuard } from "@/app/api/_shared/quotaStore";
import { authEnv, supabaseFor } from "@/app/api/_shared/authServer";
import { currentStage } from "@/lib/config/stage";
import { publicOrigin } from "@/lib/http/host";
import { handleSync, type SyncRequest } from "@/lib/sync/handler";
import { userBlobsTable } from "@/lib/sync/blob";
import { SupabaseBlobStore } from "@/lib/sync/store";

const STORE_TIMEOUT_MS = 5_000;

const syncQuota = createQuotaGuard("sync", {
  freeDailyLimit: Number(process.env.SYNC_DAILY_LIMIT) || 2000,
  accessCodes: new Map(),
});

/** A page of ours sends Origin on every write. A different one means another site is driving the user's browser. */
function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return origin === null || origin === publicOrigin(request);
}

/** Resolves the signed-in user from the session cookie, then runs the pure sync rules. Shared by the two sync routes. */
export async function runSync(request: NextRequest, target: { kind: string | null; person: string | null }): Promise<NextResponse> {
  const method = request.method as SyncRequest["method"];
  const respond = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

  if (method !== "GET" && !sameOrigin(request)) return respond(403, { error: "crossSite" });
  const env = authEnv();
  if (!env) return respond(503, { error: "unavailable" });

  const { client, apply } = supabaseFor(request, env);
  // getUser asks Supabase to verify the token; getSession alone would trust the cookie.
  const { data: userData, error } = await client.auth.getUser();
  const user = error ? null : userData.user;
  const accessToken = user ? (await client.auth.getSession()).data.session?.access_token : undefined;

  const result = await handleSync(
    { method, kind: target.kind, person: target.person, rawBody: method === "PUT" ? await request.text() : "" },
    {
      userId: user && accessToken ? user.id : null,
      store: new SupabaseBlobStore({
        url: env.url,
        anonKey: env.anonKey,
        accessToken: accessToken ?? "",
        // Signed out: handleSync answers 401 before the store is used, so these placeholders are never sent.
        userId: user?.id ?? "00000000-0000-0000-0000-000000000000",
        table: userBlobsTable(currentStage()),
        timeoutMs: STORE_TIMEOUT_MS,
        fetch: (input, init) => fetch(input, init),
      }),
      allow: async (userId) => (await syncQuota.reserve(userId, undefined)).allowed,
      log: (line) => console.error(line),
    },
  );
  return apply(respond(result.status, result.body));
}
