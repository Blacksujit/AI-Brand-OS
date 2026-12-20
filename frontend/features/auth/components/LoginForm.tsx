import { LOGIN_COPY as copy, type LoginProblem } from "@/features/auth/copy";
import { LARGE_SOLID_BUTTON, STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";
import { OfferShell } from "@/features/offer/components/OfferShell";
import type { ReturnPath } from "@/lib/auth/redirects";

interface LoginFormProps {
  problem: LoginProblem | null;
  /** Free rewrites a new account gets. */
  free: number;
  /** Where to come back to after Google; already checked against the allow-list. */
  next: ReturnPath | null;
}

/** One step: continue with Google. Anyone can sign in (spec 035 D1). */
export function LoginForm({ problem, free, next }: LoginFormProps) {
  const href = next ? `/api/auth/google?next=${encodeURIComponent(next)}` : "/api/auth/google";
  return (
    <OfferShell>
      <div className={STEP_COLUMN}>
        <h1 className={`font-display uppercase ${STEP_HEADING} text-[54px] leading-[0.92] sm:text-[72px]`}>{copy.title}</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-muted-foreground">{copy.sub(free)}</p>
        {problem && (
          <p role="alert" className="mt-8 max-w-md border border-[var(--pen)] px-4 py-3 text-sm text-[var(--pen)]">
            {copy.problems[problem]}
          </p>
        )}
        <a href={href} className={`${LARGE_SOLID_BUTTON} mt-8 inline-block w-full text-center sm:w-auto`}>
          {copy.google}
        </a>
      </div>
    </OfferShell>
  );
}
