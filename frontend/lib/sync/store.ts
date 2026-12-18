import { BODY_MAX_BYTES, checkBody, decideWrite, parseKind, parsePersonId, type BlobKind } from "@/lib/sync/blob";

export interface StoredBlob {
  body: Record<string, unknown>;
  version: number;
  updatedAt: string;
}

export type PutResult = { ok: true; version: number } | { ok: false; conflict: true };

/** The port the sync routes depend on. One instance per signed-in user. */
export interface BlobStore {
  get(personId: string, kind: BlobKind): Promise<StoredBlob | null>;
  /** `expectedVersion` null = first save. A stale or already-taken version returns a conflict, never overwrites. */
  put(personId: string, kind: BlobKind, body: unknown, expectedVersion: number | null): Promise<PutResult>;
  /** Ids of the people this user has anything stored for (for the people cap). */
  personIds(): Promise<string[]>;
  /** One person's rows (every kind, or just `kind`), for removing a client. Only this user's rows can match. */
  deletePerson(personId: string, kind?: BlobKind): Promise<void>;
  /** Everything this user stored, every person and kind ("delete everything"). */
  deleteAll(): Promise<void>;
}

/** Its message is ours: Supabase's and fetch's can repeat the token or the key, and this gets logged. */
export class SyncStoreError extends Error {
  constructor(reason: string) {
    super(`Sync store: ${reason}`);
    this.name = "SyncStoreError";
  }
}

export interface SupabaseBlobOptions {
  /** https://<project>.supabase.co */
  url: string;
  /** The public anon key. Row Level Security, not this key, keeps users apart. */
  anonKey: string;
  /** The signed-in user's session token. Never the service-role key: with it RLS would not apply. */
  accessToken: string;
  /** auth.uid() of that token; used to scope every query (RLS still enforces it). */
  userId: string;
  table: string;
  timeoutMs: number;
  fetch: typeof fetch;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads and writes user_blobs over Supabase's REST API as the user, so the table's policies decide what is visible. */
export class SupabaseBlobStore implements BlobStore {
  private readonly options: SupabaseBlobOptions;

  constructor(options: SupabaseBlobOptions) {
    if (!UUID.test(options.userId)) throw new SyncStoreError("unusable user id");
    this.options = options;
  }

  private async send(path: string, init: { method: string; body?: string; prefer?: string }): Promise<Response> {
    const { url, anonKey, accessToken, timeoutMs, fetch } = this.options;
    try {
      return await fetch(`${url.replace(/\/+$/, "")}/rest/v1/${path}`, {
        method: init.method,
        headers: {
          apikey: anonKey,
          authorization: `Bearer ${accessToken}`,
          "content-type": "application/json",
          ...(init.prefer ? { prefer: init.prefer } : {}),
        },
        body: init.body,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error: unknown) {
      throw new SyncStoreError(error instanceof Error && error.name === "TimeoutError" ? "timed out" : "unreachable");
    }
  }

  private rowFilter(personId: string, kind: BlobKind): string {
    // Validated again here: this is the last step before a value becomes part of a query string.
    if (parsePersonId(personId) === null || parseKind(kind) === null) throw new SyncStoreError("unusable person or kind");
    return `user_id=eq.${this.options.userId}&person_id=eq.${personId}&kind=eq.${kind}`;
  }

  async get(personId: string, kind: BlobKind): Promise<StoredBlob | null> {
    const filter = this.rowFilter(personId, kind);
    const response = await this.send(`${this.options.table}?${filter}&select=body,version,updated_at`, { method: "GET" });
    if (!response.ok) throw new SyncStoreError(`read rejected with status ${response.status}`);
    const rows = await readRows(response);
    const row = rows[0];
    if (!row) return null;
    if (typeof row.body !== "object" || row.body === null || typeof row.version !== "number" || typeof row.updated_at !== "string") {
      throw new SyncStoreError("read returned an unexpected row");
    }
    return { body: row.body as Record<string, unknown>, version: row.version, updatedAt: row.updated_at };
  }

  async put(personId: string, kind: BlobKind, body: unknown, expectedVersion: number | null): Promise<PutResult> {
    const filter = this.rowFilter(personId, kind);
    const mode = decideWrite(expectedVersion);
    if (mode === "invalid") throw new SyncStoreError("unusable version");
    const checked = checkBody(body);
    if (!checked.ok) throw new SyncStoreError(checked.problem === "tooLarge" ? `body over ${BODY_MAX_BYTES} bytes` : "body is not an object");

    if (mode === "create") {
      const response = await this.send(this.options.table, {
        method: "POST",
        prefer: "return=representation",
        body: JSON.stringify({ user_id: this.options.userId, person_id: personId, kind, body, version: 1 }),
      });
      if (response.status === 409) return { ok: false, conflict: true };
      if (!response.ok) throw new SyncStoreError(`write rejected with status ${response.status}`);
      return { ok: true, version: 1 };
    }

    const next = (expectedVersion as number) + 1;
    const response = await this.send(`${this.options.table}?${filter}&version=eq.${expectedVersion}`, {
      method: "PATCH",
      prefer: "return=representation",
      body: JSON.stringify({ body, version: next, updated_at: new Date().toISOString() }),
    });
    if (!response.ok) throw new SyncStoreError(`write rejected with status ${response.status}`);
    const rows = await readRows(response);
    return rows.length === 0 ? { ok: false, conflict: true } : { ok: true, version: next };
  }

  async personIds(): Promise<string[]> {
    const response = await this.send(`${this.options.table}?user_id=eq.${this.options.userId}&select=person_id&limit=200`, { method: "GET" });
    if (!response.ok) throw new SyncStoreError(`read rejected with status ${response.status}`);
    const ids = new Set<string>();
    for (const row of await readRows(response)) {
      if (typeof row.person_id !== "string") throw new SyncStoreError("read returned an unexpected row");
      ids.add(row.person_id);
    }
    return [...ids];
  }

  async deletePerson(personId: string, kind?: BlobKind): Promise<void> {
    // Validated here too: this is the last step before a value becomes part of a query string.
    if (parsePersonId(personId) === null || (kind !== undefined && parseKind(kind) === null)) throw new SyncStoreError("unusable person or kind");
    const filter = `user_id=eq.${this.options.userId}&person_id=eq.${personId}${kind ? `&kind=eq.${kind}` : ""}`;
    const response = await this.send(`${this.options.table}?${filter}`, { method: "DELETE" });
    if (!response.ok) throw new SyncStoreError(`delete rejected with status ${response.status}`);
  }

  async deleteAll(): Promise<void> {
    const response = await this.send(`${this.options.table}?user_id=eq.${this.options.userId}`, { method: "DELETE" });
    if (!response.ok) throw new SyncStoreError(`delete rejected with status ${response.status}`);
  }
}

async function readRows(response: Response): Promise<Array<Record<string, unknown>>> {
  try {
    const data: unknown = await response.json();
    return Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [];
  } catch {
    throw new SyncStoreError("response was not JSON");
  }
}
