import type { KeyValueStorage } from "@/lib/storage/local";
import type { BlobKind } from "@/lib/sync/blob";
import { adoptPeople, mergePeople, mergeVault, mergeVoice } from "@/lib/sync/merge";
import { DEFAULT_PERSON_ID, parsePeople, PEOPLE_STORAGE_KEY, personKey, readActivePersonId } from "@/lib/people/people";
import { parseVault } from "@/lib/vault/vault";
import { parseVoiceProfile } from "@/lib/voice/fingerprint";

/**
 * The browser's side of sync (spec 034 section 9). Pure: fetch, storage and the clock are passed in.
 * localStorage stays the source the hooks read; this layer copies it to the server and back.
 * Per (person, kind) it remembers the server version and a hash of what it last synced, so it can tell
 * "only the server changed" (replace local) from "both changed" (merge, never overwrite).
 */

/** Same strings as the hooks' own storage keys; test/syncKeys.test.ts checks they still match. */
export const VAULT_KEY = "plainspoke-vault";
export const VOICE_KEY = "plainspoke-voice";
export const SYNC_NOTE_KEY = "plainspoke-sync-last";
const STATE_PREFIX = "plainspoke-sync-";

export interface SyncResponse {
  status: number;
  ok: boolean;
  json(): Promise<unknown>;
}

export interface SyncDeps {
  fetch(url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }): Promise<SyncResponse>;
  storage: KeyValueStorage;
  now(): number;
  /** Called the moment sync rewrites a stored key, before any upload: a page still holding the old copy would save it back. */
  onWritten?(key: string): void;
}

export interface SyncResult {
  /** False when anything failed; local data is untouched by a failure. */
  ok: boolean;
  /** True when local data was rewritten, so the page should reload once for the hooks to read it. */
  reload: boolean;
  signedIn: boolean;
}

interface Target<T> {
  kind: BlobKind;
  person: string;
  localKey: string;
  parse(raw: unknown): T | null;
  merge(local: T | null, remote: T): T;
  /** What replaces local when only the server changed. */
  adopt(local: T | null, remote: T): T;
  /** The part that counts as "changed": a device-only choice (the active person) must not. */
  canon(value: T): string;
}

type Outcome = { ok: boolean; changed: boolean; signedOut?: boolean };
const done: Outcome = { ok: true, changed: false };
const failed: Outcome = { ok: false, changed: false };

function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
}

const PERSON_PATTERN = /^[a-z0-9-]{1,64}$/;

function vaultTarget(person: string): Target<ReturnType<typeof parseVault> & object> {
  return { kind: "vault", person, localKey: personKey(VAULT_KEY, person), parse: parseVault, merge: mergeVault, adopt: (_l, r) => r, canon: (v) => JSON.stringify(v) };
}
function voiceTarget(person: string): Target<ReturnType<typeof parseVoiceProfile> & object> {
  return { kind: "voice", person, localKey: personKey(VOICE_KEY, person), parse: parseVoiceProfile, merge: mergeVoice, adopt: (_l, r) => r, canon: (v) => JSON.stringify(v) };
}
function peopleTarget(): Target<ReturnType<typeof parsePeople> & object> {
  return {
    kind: "people",
    person: DEFAULT_PERSON_ID,
    localKey: PEOPLE_STORAGE_KEY,
    parse: parsePeople,
    merge: mergePeople,
    adopt: adoptPeople,
    canon: (v) => JSON.stringify(v.people),
  };
}

function stateKey(t: { kind: string; person: string }): string {
  return `${STATE_PREFIX}${t.kind}-${t.person}`;
}

function readState(storage: KeyValueStorage, t: { kind: string; person: string }): { version: number; hash: string } | null {
  try {
    const raw: unknown = JSON.parse(storage.getItem(stateKey(t)) ?? "null");
    if (typeof raw !== "object" || raw === null) return null;
    const { version, hash: h } = raw as Record<string, unknown>;
    return typeof version === "number" && typeof h === "string" ? { version, hash: h } : null;
  } catch {
    return null;
  }
}

function writeState(storage: KeyValueStorage, t: { kind: string; person: string }, version: number, h: string): void {
  storage.setItem(stateKey(t), JSON.stringify({ version, hash: h }));
}

async function readJson(response: SyncResponse): Promise<Record<string, unknown>> {
  try {
    const data = await response.json();
    return typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const JSON_HEADERS = { "content-type": "application/json" };

async function syncTarget<T>(deps: SyncDeps, t: Target<T>, canRetry = true): Promise<Outcome> {
  const { storage } = deps;
  const path = `/api/sync/${t.kind}?person=${t.person}`;

  const got = await deps.fetch(path);
  if (got.status === 401) return { ok: true, changed: false, signedOut: true };
  if (!got.ok) return failed;
  const blob = (await readJson(got)).blob as { version?: unknown; body?: unknown } | null | undefined;

  // Read local only now: something saved while the request was on its way must be merged, not overwritten.
  // Nothing may await between here and the writes to t.localKey below.
  const localText = storage.getItem(t.localKey);
  let local: T | null = null;
  try {
    local = localText === null ? null : t.parse(JSON.parse(localText));
  } catch {
    local = null;
  }
  const state = readState(storage, t);
  const localHash = hash(local ? t.canon(local) : "");

  const push = async (value: T, version: number | null): Promise<Outcome | "conflict"> => {
    const put = await deps.fetch(path, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ version, body: value }) });
    if (put.status === 409) return "conflict";
    if (!put.ok) return failed;
    const next = (await readJson(put)).version;
    if (typeof next !== "number") return failed;
    writeState(storage, t, next, hash(t.canon(value)));
    return done;
  };
  const afterPush = async (result: Outcome | "conflict", changed: boolean): Promise<Outcome> => {
    if (result === "conflict") {
      if (!canRetry) return failed;
      const again = await syncTarget(deps, t, false);
      return { ...again, changed: again.changed || changed };
    }
    return result.ok ? { ok: true, changed } : result;
  };

  if (!blob) {
    storage.removeItem(stateKey(t));
    return local ? afterPush(await push(local, null), false) : done;
  }
  if (typeof blob.version !== "number") return failed;
  const remote = t.parse(blob.body);
  if (remote === null) return failed; // unreadable server copy: never replaces local data

  // Another sync here finished while this answer was on its way: ask again. Still older the second time means the
  // server copy was deleted and started over, which the merge below handles.
  if (state && state.version > blob.version && canRetry) return syncTarget(deps, t, false);

  if (state && state.version === blob.version) {
    if (local === null) {
      if (localText !== null) return done; // damaged local data: leave both alone
      // Cleared on this device: remove the server copy too.
      const del = await deps.fetch(`/api/sync?person=${t.person}&kind=${t.kind}`, { method: "DELETE" });
      if (!del.ok) return failed;
      storage.removeItem(stateKey(t));
      return done;
    }
    return localHash === state.hash ? done : afterPush(await push(local, state.version), false);
  }

  const write = (value: T): boolean => {
    const text = JSON.stringify(value);
    storage.setItem(t.localKey, text);
    if (text === localText) return false;
    deps.onWritten?.(t.localKey);
    return true;
  };
  try {
    if (state && local && localHash === state.hash) {
      // Only the server moved on: take its copy (a delete on another device propagates).
      const changed = write(t.adopt(local, remote));
      writeState(storage, t, blob.version, hash(t.canon(t.adopt(local, remote))));
      return { ok: true, changed };
    }
    const merged = t.merge(local, remote);
    const changed = write(merged);
    if (t.canon(merged) === t.canon(remote)) {
      writeState(storage, t, blob.version, hash(t.canon(merged)));
      return { ok: true, changed };
    }
    return afterPush(await push(merged, blob.version), changed);
  } catch {
    return failed; // the browser refused the write (quota, private mode)
  }
}

function targetsFor(person: string): Array<Target<unknown>> {
  return [vaultTarget(person), voiceTarget(person)] as Array<Target<unknown>>;
}

function recordResult(deps: SyncDeps, ok: boolean): void {
  try {
    deps.storage.setItem(SYNC_NOTE_KEY, JSON.stringify({ at: deps.now(), ok }));
  } catch {
    // Nowhere to note it; sync itself is unaffected.
  }
}

/** Whole pass for one page load: people first (so clients from another device appear), then the active person's vault and voice. */
export async function syncAll(deps: SyncDeps): Promise<SyncResult> {
  try {
    const status = await deps.fetch("/api/auth/status");
    if (!status.ok || (await readJson(status)).signedIn !== true) return { ok: true, reload: false, signedIn: false };

    let reload = false;
    let ok = true;
    const run = async (t: Target<unknown>): Promise<boolean> => {
      const outcome = await syncTarget(deps, t);
      ok = ok && outcome.ok;
      reload = reload || outcome.changed;
      return !outcome.signedOut;
    };
    if (!(await run(peopleTarget() as Target<unknown>))) return { ok: true, reload, signedIn: false };

    // Only the active person: with 25 people a full pass was ~52 sequential requests per load and used up
    // the daily sync allowance. Others sync when they become active (switching reloads) or on their own save.
    for (const t of targetsFor(readActivePersonId(deps.storage))) if (!(await run(t))) return { ok: true, reload, signedIn: false };
    recordResult(deps, ok);
    return { ok, reload, signedIn: true };
  } catch {
    recordResult(deps, false);
    return { ok: false, reload: false, signedIn: true };
  }
}

/** One saved storage key: sync just that target. Keys this layer doesn't own are ignored. */
export async function syncKey(deps: SyncDeps, key: string): Promise<SyncResult> {
  const target = targetForKey(key);
  if (!target) return { ok: true, reload: false, signedIn: true };
  try {
    const outcome = await syncTarget(deps, target);
    recordResult(deps, outcome.ok);
    return { ok: outcome.ok, reload: outcome.changed, signedIn: !outcome.signedOut };
  } catch {
    recordResult(deps, false);
    return { ok: false, reload: false, signedIn: true };
  }
}

function targetForKey(key: string): Target<unknown> | null {
  if (key === PEOPLE_STORAGE_KEY) return peopleTarget() as Target<unknown>;
  for (const base of [VAULT_KEY, VOICE_KEY]) {
    if (key !== base && !key.startsWith(`${base}:`)) continue;
    const person = key === base ? DEFAULT_PERSON_ID : key.slice(base.length + 1);
    if (!PERSON_PATTERN.test(person)) return null;
    return (base === VAULT_KEY ? vaultTarget(person) : voiceTarget(person)) as Target<unknown>;
  }
  return null;
}

/** Forget what was synced for one person (their local data was removed). */
export function forgetPerson(storage: KeyValueStorage, person: string): void {
  for (const kind of ["vault", "voice"]) storage.removeItem(stateKey({ kind, person }));
}

/** "Delete everything": remove every stored copy on the server and forget all remembered versions. Local data stays. */
export async function deleteEverything(deps: SyncDeps, people: readonly string[]): Promise<boolean> {
  const response = await deps.fetch("/api/sync", { method: "DELETE" });
  if (!response.ok) return false;
  for (const person of [DEFAULT_PERSON_ID, ...people]) forgetPerson(deps.storage, person);
  deps.storage.removeItem(stateKey({ kind: "people", person: DEFAULT_PERSON_ID }));
  return true;
}

/** A client was removed on this device: remove her server copy too (best effort; "delete everything" is the backstop). */
export async function removePersonRemote(deps: SyncDeps, person: string): Promise<void> {
  forgetPerson(deps.storage, person);
  if (!PERSON_PATTERN.test(person) || person === DEFAULT_PERSON_ID) return;
  try {
    await deps.fetch(`/api/sync?person=${person}`, { method: "DELETE" });
  } catch {
    // Offline: the copy stays on the server until delete-everything.
  }
}
