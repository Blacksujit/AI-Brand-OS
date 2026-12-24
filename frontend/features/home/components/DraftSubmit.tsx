import { JOURNEY_ALERT } from "@/features/layout/styles";
import type { DraftProblem } from "@/features/home/draftCheck";
import { LARGE_OFF_BUTTON, LARGE_SOLID_BUTTON } from "@/features/redpen/styles";

/** Why the draft can't be marked. Give its id to the field as `problemId`. */
export function DraftProblemNote({ id, problem }: { id: string; problem: DraftProblem | null }) {
  if (!problem) return null;
  return (
    <p id={id} role="alert" className={`mb-4 ${JOURNEY_ALERT}`}>
      {problem.message}
    </p>
  );
}

interface DraftSubmitProps {
  label: string;
  problem: DraftProblem | null;
  busy?: boolean;
}

/** The one button under a draft. Dark from the start: pressed too early, it says what is missing. Outlined only for text we can't take. */
export function DraftSubmit({ label, problem, busy = false }: DraftSubmitProps) {
  const refused = problem?.kind === "refused";
  return (
    <button
      type="submit"
      disabled={busy}
      aria-disabled={refused || undefined}
      className={`${refused ? LARGE_OFF_BUTTON : LARGE_SOLID_BUTTON} w-full desk:w-auto`}
    >
      {label}
    </button>
  );
}
