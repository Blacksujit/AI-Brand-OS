/**
 * Signed share-card tokens. The payload never holds the post: a score card has the score and the roast headline,
 * a fix card has the scores before and after a rewrite and the stock phrases it cut (entries of our own phrase
 * lists, never the user's text). Signing stops anyone from putting arbitrary text on our domain's share page and
 * OG image. Format: base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload part)).
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export interface ScoreCard {
  /** Slop score, 0–100. */
  s: number;
  /** Roast headline. */
  h: string;
}

export interface FixCard {
  k: "fix";
  /** Generic score of the draft, 0–100. */
  s: number;
  /** Generic score of the rewrite, 0–100. */
  a: number;
  /** Stock phrases the rewrite cut, 1 to FIX_PHRASES_MAX. */
  x: string[];
}

export type CardPayload = ScoreCard | FixCard;

export const FIX_PHRASES_MAX = 3;
export const FIX_PHRASE_LENGTH_MAX = 40;
const HEADLINE_MAX = 90;
const TOKEN_MAX = 600;

export function isFixCard(card: CardPayload): card is FixCard {
  return "k" in card && card.k === "fix";
}

function clamp(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function isScore(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

function isPhraseList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= FIX_PHRASES_MAX &&
    value.every((p) => typeof p === "string" && p.length > 0 && p.length <= FIX_PHRASE_LENGTH_MAX)
  );
}

function clean(payload: CardPayload): CardPayload {
  if (isFixCard(payload)) {
    const x = payload.x.filter((p) => p.length > 0 && p.length <= FIX_PHRASE_LENGTH_MAX).slice(0, FIX_PHRASES_MAX);
    return { k: "fix", s: clamp(payload.s), a: clamp(payload.a), x };
  }
  return { s: clamp(payload.s), h: payload.h.slice(0, HEADLINE_MAX) };
}

function parsePayload(parsed: unknown): CardPayload | null {
  if (typeof parsed !== "object" || parsed === null) return null;
  const { k, s, h, a, x } = parsed as Record<string, unknown>;
  if (!isScore(s)) return null;
  if (k === "fix") return isScore(a) && isPhraseList(x) ? { k, s, a, x } : null;
  if (k !== undefined) return null;
  if (typeof h !== "string" || h.length === 0 || h.length > HEADLINE_MAX) return null;
  return { s, h };
}

function toBase64Url(value: Buffer | string): string {
  return Buffer.from(value).toString("base64url");
}

export class CardSigner {
  private readonly secret: string;

  constructor(secret: string) {
    if (secret.length < 16) throw new Error("CardSigner secret must be at least 16 characters");
    this.secret = secret;
  }

  private mac(data: string): string {
    return toBase64Url(createHmac("sha256", this.secret).update(data).digest());
  }

  sign(payload: CardPayload): string {
    const data = toBase64Url(JSON.stringify(clean(payload)));
    return `${data}.${this.mac(data)}`;
  }

  /** Returns the payload when the token is authentic and well-formed, otherwise null. */
  verify(token: string | null | undefined): CardPayload | null {
    if (!token || token.length > TOKEN_MAX) return null;
    const [data, signature, extra] = token.split(".");
    if (!data || !signature || extra !== undefined) return null;
    const expected = Buffer.from(this.mac(data));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    try {
      return parsePayload(JSON.parse(Buffer.from(data, "base64url").toString("utf8")));
    } catch {
      return null;
    }
  }
}
