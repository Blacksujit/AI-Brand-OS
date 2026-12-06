import { REDPEN_COPY } from "@/features/redpen/copy";
import { TEXT_LINK } from "@/features/redpen/ui";

interface BetaNoteProps {
  /** Without it the label still shows, with no link. */
  supportEmail: string | null;
}

/** Beta label and a feedback email link. The email starts empty: the visitor's post is never put in it. */
export function BetaNote({ supportEmail }: BetaNoteProps) {
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <span className="rounded-[4px] border border-[var(--pen-red)] px-2 py-0.5 font-bold text-[var(--pen-red)]">
        {REDPEN_COPY.betaLabel}
      </span>
      {supportEmail && (
        <>
          <span>{REDPEN_COPY.feedbackLead}</span>
          <a
            href={`mailto:${supportEmail}?subject=${encodeURIComponent(REDPEN_COPY.feedbackSubject)}`}
            className={TEXT_LINK}
          >
            {REDPEN_COPY.feedbackLink}
          </a>
        </>
      )}
    </p>
  );
}
