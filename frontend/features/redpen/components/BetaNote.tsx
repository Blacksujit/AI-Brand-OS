import { REDPEN_COPY } from "@/features/redpen/copy";
import { LABEL, TEXT_BUTTON } from "@/features/redpen/styles";

interface BetaNoteProps {
  /** Without it the label still shows, with no link. */
  supportEmail: string | null;
}

/** Beta label and a feedback email link. The email starts empty: the visitor's post is never put in it. */
export function BetaNote({ supportEmail }: BetaNoteProps) {
  return (
    <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-muted-foreground">
      <span className={LABEL}>
        {REDPEN_COPY.betaLabel}
      </span>
      {supportEmail && (
        <>
          <span>{REDPEN_COPY.feedbackLead}</span>
          <a
            href={`mailto:${supportEmail}?subject=${encodeURIComponent(REDPEN_COPY.feedbackSubject)}`}
            className={TEXT_BUTTON}
          >
            {REDPEN_COPY.feedbackLink}
          </a>
        </>
      )}
    </p>
  );
}
