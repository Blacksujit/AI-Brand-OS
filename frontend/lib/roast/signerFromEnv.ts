import { CardSigner, type CardPayload } from "@/lib/roast/card";

/** Card signer from ROAST_CARD_SECRET, or null when unset (share links then carry no headline). */
export function createCardSignerFromEnv(): CardSigner | null {
  const secret = process.env.ROAST_CARD_SECRET?.trim();
  return secret && secret.length >= 16 ? new CardSigner(secret) : null;
}

/** Verifies a share token from a URL; null means "show the neutral card". */
export function readCardToken(token: string | string[] | null | undefined): CardPayload | null {
  const value = Array.isArray(token) ? token[0] : token;
  return createCardSignerFromEnv()?.verify(value) ?? null;
}
