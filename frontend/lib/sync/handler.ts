import { BODY_MAX_BYTES, checkBody, decideWrite, parseKind, parsePersonId } from "@/lib/sync/blob";
import { SyncStoreError, type BlobStore } from "@/lib/sync/store";

/** Spec 034: one account keeps at most this many people (client workspaces). */
export const MAX_PEOPLE = 25;

export interface SyncRequest {
  method: "GET" | "PUT" | "DELETE";
  /** From the URL path; unchecked. */
  kind: string | null;
  /** From the query string; unchecked. */
  person: string | null;
  rawBody: string;
}

export interface SyncDeps {
  /** The verified signed-in user, or null. */
  userId: string | null;
  /** Talks to the database as that user. */
  store: BlobStore;
  /** Spends one use of the user's daily allowance. */
  allow: (userId: string) => Promise<boolean>;
  log: (line: string) => void;
}

export interface SyncResult {
  status: number;
  body: Record<string, unknown>;
}

const reply = (status: number, error?: string, extra: Record<string, unknown> = {}): SyncResult => ({ status, body: error ? { error, ...extra } : extra });

// A wrapper around the body (version, braces) needs a little room above BODY_MAX_BYTES; more than this is never read.
const RAW_MAX_BYTES = BODY_MAX_BYTES + 1024;

/** The sync rules for one request. No framework, no network: the route supplies the user, the store and the allowance. */
export async function handleSync(request: SyncRequest, deps: SyncDeps): Promise<SyncResult> {
  const { userId, store } = deps;
  if (!userId) return reply(401, "signedOut");
  if (!(await deps.allow(userId))) return reply(429, "tooMany");

  try {
    if (request.method === "DELETE") {
      // No target at all = delete everything. Any target must be valid: a bad one is refused, never widened.
      if (request.person === null && request.kind === null) {
        await store.deleteAll();
        return reply(200, undefined, { deleted: true });
      }
      const person = parsePersonId(request.person);
      const kind = request.kind === null ? undefined : parseKind(request.kind);
      if (!person || kind === null) return reply(400, "badTarget");
      await store.deletePerson(person, kind);
      return reply(200, undefined, { deleted: true });
    }
    const kind = parseKind(request.kind);
    const person = parsePersonId(request.person);
    if (!kind || !person) return reply(400, "badTarget");

    if (request.method === "GET") return reply(200, undefined, { blob: await store.get(person, kind) });

    if (Buffer.byteLength(request.rawBody, "utf8") > RAW_MAX_BYTES) return reply(413, "tooLarge");
    const parsed = parseJson(request.rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return reply(400, "badBody");
    const { version = null, body } = parsed as { version?: unknown; body?: unknown };
    if (version !== null && (typeof version !== "number" || decideWrite(version) === "invalid")) return reply(400, "badVersion");
    const checked = checkBody(body);
    if (!checked.ok) return checked.problem === "tooLarge" ? reply(413, "tooLarge") : reply(400, "badBody");

    // Only a first save of a person who is not stored yet can grow the count.
    if ((version === null || version === undefined) && !(await store.get(person, kind))) {
      const people = await store.personIds();
      if (!people.includes(person) && people.length >= MAX_PEOPLE) return reply(422, "tooManyPeople", { limit: MAX_PEOPLE });
    }
    const result = await store.put(person, kind, body, version as number | null);
    return result.ok ? reply(200, undefined, { version: result.version }) : reply(409, "conflict");
  } catch (error: unknown) {
    // Only our own message is logged: it never holds the body, the token or the key (SyncStoreError).
    deps.log(`[sync] ${request.method} failed: ${error instanceof SyncStoreError ? error.message : "unexpected error"}`);
    return reply(502, "unavailable");
  }
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
