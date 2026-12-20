import type { Stage } from "@/lib/config/stage";

/**
 * Rules for what a signed-in user may store on the server (spec 034). Pure: no storage, no network.
 * Everything that ends up in a query string or a table row passes one of these first.
 */
export const BLOB_KINDS = ["vault", "voice", "people"] as const;
export type BlobKind = (typeof BLOB_KINDS)[number];

/** Same characters as people ids (lib/people/people.ts), so an id can't bend a query into another person's row. */
const PERSON_ID_PATTERN = /^[a-z0-9-]{1,64}$/;

export const BODY_MAX_BYTES = 256 * 1024;

export function parseKind(raw: unknown): BlobKind | null {
  return BLOB_KINDS.find((kind) => kind === raw) ?? null;
}

export function parsePersonId(raw: unknown): string | null {
  return typeof raw === "string" && PERSON_ID_PATTERN.test(raw) ? raw : null;
}

export type BodyCheck = { ok: true; json: string } | { ok: false; problem: "notObject" | "tooLarge" };

/** A body is one JSON object, at most BODY_MAX_BYTES once written out (bytes, so accents and rupee signs count in full). */
export function checkBody(body: unknown): BodyCheck {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, problem: "notObject" };
  const json = JSON.stringify(body);
  if (Buffer.byteLength(json, "utf8") > BODY_MAX_BYTES) return { ok: false, problem: "tooLarge" };
  return { ok: true, json };
}

/** No version sent = first save (create). A positive whole version = update that exact version. Anything else is a bad request. */
export function decideWrite(sentVersion: number | null): "create" | "update" | "invalid" {
  if (sentVersion === null) return "create";
  return typeof sentVersion === "number" && Number.isInteger(sentVersion) && sentVersion >= 1 ? "update" : "invalid";
}

/** Staging writes to its own copy, like the waitlist (spec 029). */
export function userBlobsTable(stage: Stage): string {
  return stage === "production" ? "user_blobs" : "user_blobs_staging";
}
