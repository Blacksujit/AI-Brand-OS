import Link from "next/link";
import { HOME_COPY } from "@/features/home/copy";
import { proPlan } from "@/features/offer/content";
import { shortDay } from "@/features/posts/copy";
import { LARGE_SOLID_BUTTON, TEXT_LINK } from "@/features/redpen/styles";
import { pickBriefQuestions } from "@/lib/brief/questions";
import { BRIEF_QUESTIONS } from "@/lib/prompts/brief";
import type { RecentPost } from "@/lib/posts/recent";
import type { Fact } from "@/lib/vault/vault";

const copy = HOME_COPY.pro;
const CARD = "min-w-0 border p-5";
const CARD_LABEL = "text-xs font-bold uppercase tracking-[0.08em]";

/** A channel Pro would write. Empty on purpose: nothing is shown that was not written. */
function EmptySlot({ channel }: { channel: string }) {
  return (
    <div className={`${CARD} flex flex-col border-dashed border-muted-foreground`}>
      <p className={`${CARD_LABEL} text-muted-foreground`}>{channel}</p>
      <p className="mt-auto pt-6 font-hand text-xl text-muted-foreground">{copy.slot}</p>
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
    <section id="pro" aria-labelledby="pro-title" className="mt-20 scroll-mt-24 border-t border-foreground pt-10">
      <p className="font-hand text-2xl text-[var(--pen)]">{copy.eyebrow(shortDay(post.at))}</p>
      <h2 id="pro-title" className="mt-1 font-display text-3xl uppercase text-foreground">
        {copy.title}
      </h2>
      <p className="mt-3 max-w-[60ch] text-muted-foreground">{copy.sub}</p>

      <div className="mt-8 grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className={`${CARD} border-foreground bg-[var(--sheet)]`}>
          <p className={`${CARD_LABEL} text-foreground`}>
            LinkedIn · <span className="text-muted-foreground">{copy.written}</span>
          </p>
          <p className="mt-3 line-clamp-6 whitespace-pre-line break-words text-sm text-foreground">{post.post}</p>
        </div>
        <EmptySlot channel="X" />
        <EmptySlot channel="Threads" />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end">
        <div>
          <h3 className="font-hand text-[26px] leading-tight text-[var(--pen)]">{copy.briefTitle}</h3>
          <p className="mt-2 text-sm text-muted-foreground">{copy.briefSub}</p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-foreground">
            {questions.map((q) => (
              <li key={q.ask}>{q.ask}</li>
            ))}
          </ol>
        </div>
        <div>
          <Link href={`/pay/${proPlan.price.item}`} className={`${LARGE_SOLID_BUTTON} w-full`}>
            {copy.getPro(proPlan.price.inr)}
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">{copy.terms(proPlan.periodFixes)}</p>
          <Link href="/pricing" className={`${TEXT_LINK} inline-flex min-h-[44px] items-center`}>
            {copy.plans}
          </Link>
        </div>
      </div>
    </section>
  );
}
