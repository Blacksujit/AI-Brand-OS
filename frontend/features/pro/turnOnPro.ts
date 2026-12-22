import { checkCode, type CodeCheck } from "@/features/auth/account";
import { TURN_ON_COPY as copy } from "@/features/pro/copy";

export type TurnOnResult =
  | { on: true; line: string }
  | ({ on: false } & KeyProblem);

export interface KeyProblem {
  message: string;
  /** The key itself is the problem, not our check or the browser. */
  badKey: boolean;
  /** The key was real but has nothing left, so the way forward is the pricing page. */
  payAgain: boolean;
}

type Refusal = Exclude<CodeCheck["status"], "on">;

const problem = (status: Refusal, message: string): KeyProblem => ({
  message,
  badKey: status !== "unavailable",
  payAgain: status === "ended" || status === "usedUp",
});

/** Asks the server whether this key gives Pro right now, and words the answer for the "Turn on Pro" page. */
export async function turnOnPro(fetchFn: typeof fetch, key: string): Promise<TurnOnResult> {
  const check = await checkCode(fetchFn, key);
  if (check.status === "on") return { on: true, line: copy.on.line(check.expiresOn, check.remaining) };
  return { on: false, ...problem(check.status, copy.refused[check.status]) };
}

/** What the form starts with when the key saved in this browser did not turn Pro on. */
export function afterSavedKey(savedKey: string, result: KeyProblem): { key: string; problem: KeyProblem } {
  // An outage says nothing about the key: keep it, so trying again is one press.
  if (!result.badKey) return { key: savedKey, problem: result };
  // The field is empty and waiting for a new key, so nothing in it is wrong.
  return { key: "", problem: { message: copy.savedKeyDone, badKey: false, payAgain: result.payAgain } };
}
