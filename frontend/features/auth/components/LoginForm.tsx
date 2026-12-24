import { LOGIN_COPY as copy, type LoginProblem } from "@/features/auth/copy";
import { TraceExample } from "@/features/auth/components/TraceExample";
import { INK_ALERT, LARGE_SOLID_BUTTON, PAGE_HEADING_SIZE, STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";
import { DESK_COLUMNS } from "@/features/layout/styles";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { googleSignInHref, type ReturnPath } from "@/lib/auth/redirects";

interface LoginFormProps {
  problem: LoginProblem | null;
  /** Free posts a new account gets. */
  free: number;
  /** Where to come back to after Google; already checked against the allow-list. */
  next: ReturnPath | null;
}

/** One step: continue with Google. Anyone can sign in (spec 035 D1). */
export function LoginForm({ problem, free, next }: LoginFormProps) {
  const href = googleSignInHref(next);
  return (
    <OfferShell>
      <div className={`${STEP_COLUMN} ${DESK_COLUMNS}`}>
        <div>
          <h1 className={`font-display uppercase ${STEP_HEADING} ${PAGE_HEADING_SIZE} text-balance`}>{copy.title(free)}</h1>
          <p className="mt-4 max-w-[52ch] text-pretty text-lg text-muted-foreground">{copy.sub}</p>
          {problem && (
            <p role="alert" className={`mt-6 ${INK_ALERT}`}>
              {copy.problems[problem]}
            </p>
          )}
          <a href={href} className={`${LARGE_SOLID_BUTTON} mt-6 w-full desk:w-auto`}>
            {copy.google}
          </a>
        </div>
        <TraceExample />
      </div>
    </OfferShell>
  );
}
