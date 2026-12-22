import { checkCode } from "@/features/auth/account";
import { TURN_ON_COPY as copy } from "@/features/pro/copy";

export type TurnOnResult =
  | { on: true; line: string }
  /** `payAgain`: the key was real but has nothing left, so the way forward is the pricing page. */
  | { on: false; message: string; payAgain: boolean };

/** Asks the server whether this key gives Pro right now, and words the answer for the "Turn on Pro" page. */
export async function turnOnPro(fetchFn: typeof fetch, key: string): Promise<TurnOnResult> {
  const check = await checkCode(fetchFn, key);
  if (check.status === "on") return { on: true, line: copy.on.line(check.expiresOn, check.remaining) };
  return {
    on: false,
    message: copy.refused[check.status],
    payAgain: check.status === "ended" || check.status === "usedUp",
  };
}
