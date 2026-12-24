import Link from "next/link";
import { HOME_COPY } from "@/features/home/copy";
import { JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SMALL } from "@/features/layout/styles";
import { proPlan } from "@/features/offer/content";
import { shortDay } from "@/features/posts/copy";
import { LARGE_OUTLINE_BUTTON } from "@/features/redpen/styles";
import { pickBriefQuestions } from "@/lib/brief/questions";
import { BRIEF_QUESTIONS } from "@/lib/prompts/brief";
import type { RecentPost } from "@/lib/posts/recent";
import type { Fact } from "@/lib/vault/vault";

const copy = HOME_COPY.pro;
const CARD_LABEL = "text-base font-bold leading-6";

/** A channel Pro would write. Empty on purpose: nothing is shown that was not written. */
function EmptySlot({ channel }: { channel: string }) {
  return (
    <div className={"flex min-w-0 flex-col border border-dashed border-muted-foreground p-4"}>
      <p className={`${CARD_LABEL} text-muted-foreground`}>{channel}</p>
      <p className="mt-auto pt-4 font-hand text-2xl leading-6 text-muted-foreground">{copy.slot}</p>
    </div>
  );
}

interface ProStripProps {
  /** The newest post on this device; the strip only appears when there is one. */
  post: RecentPost;
  facts: readonly Fact[];
}

/** Free plan only: what Pro adds to the author's own last post, and the brief it would start with (spec 036 S4). */
export function ProStrip({ post, facts }: ProStripProps) {
  const questions = pickBriefQuestions(BRIEF_QUESTIONS, facts);
  return (
    <section id="pro" aria-labelledby="pro-title" className="mt-12 scroll-mt-24 border-t border-foreground pt-6">
      <p className="font-hand text-2xl text-[var(--pen)]">{copy.eyebrow(shortDay(post.at))}</p>
      <h2 id="pro-title" className="mt-1 font-display text-[32px] uppercase leading-none text-foreground">
        {copy.title}
      </h2>
      <p className="mt-3 text-muted-foreground">{copy.sub}</p>

      <div className={`mt-6 ${JOURNEY_SHEET}`}>
        <p className={`${CARD_LABEL} text-foreground`}>
          LinkedIn · <span className="text-muted-foreground">{copy.written}</span>
        </p>
        <p className="mt-2 line-clamp-6 whitespace-pre-line break-words text-base leading-6 text-foreground">{post.post}</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <EmptySlot channel="X" />
        <EmptySlot channel="Threads" />
      </div>

      <h3 className="mt-6 text-lg font-extrabold leading-6 text-foreground">{copy.briefTitle}</h3>
      <p className={`mt-2 ${JOURNEY_SMALL}`}>{copy.briefSub}</p>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-foreground">
        {questions.map((q) => (
          <li key={q.ask}>{q.ask}</li>
        ))}
      </ol>

      {/* Outlined: the filled button on this screen is the one in the dock. */}
      <Link href={`/pay/${proPlan.price.item}`} className={`${LARGE_OUTLINE_BUTTON} mt-6 w-full desk:w-auto`}>
        {copy.getPro(proPlan.price.inr)}
      </Link>
      <p className={`mt-2 ${JOURNEY_SMALL}`}>{copy.terms(proPlan.periodFixes)}</p>
      <Link href="/pricing" className={JOURNEY_LINK}>
        {copy.plans}
      </Link>
    </section>
  );
}
