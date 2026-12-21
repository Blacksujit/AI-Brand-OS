import Link from "next/link";
import { HOME_COPY, type Margin } from "@/features/home/copy";
import { TEXT_LINK } from "@/features/redpen/styles";
import { siteConfig } from "@/lib/config/site";

const copy = HOME_COPY.margin;
const HAND_TITLE = "font-hand text-[28px] leading-tight text-[var(--pen)]";

/** One free rewrite: an empty box, struck through in red pen once used. */
function PenBox({ used, small }: { used: boolean; small: boolean }) {
  const size = small ? 30 : 44;
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 44 44">
      <rect x="3" y="3" width="38" height="38" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
      {used && <path d="M8 34 L36 9" stroke="var(--pen)" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  );
}

export function PenBoxes({ margin, small = false }: { margin: Extract<Margin, { kind: "free" }>; small?: boolean }) {
  if (margin.used.length === 0) return null;
  return (
    <div role="img" aria-label={margin.label} className={`flex text-foreground ${small ? "gap-2.5" : "gap-3"}`}>
      {margin.used.map((used, i) => (
        <PenBox key={i} used={used} small={small} />
      ))}
    </div>
  );
}

interface PlanMarginProps {
  margin: Margin;
  /** Free only: the Pro price and where "see what Pro adds" goes (#pro when the strip is on the page, else /pricing). */
  upsell: { price: number; href: string } | null;
}

/** The free-rewrite count (or the Pro line) beside the draft box. Loading and unreadable say so; no number is guessed. */
export function PlanMargin({ margin, upsell }: PlanMarginProps) {
  return (
    <aside aria-label="Your plan" className="self-start border-l-2 border-[var(--pen)]/45 pl-7 lg:mt-14 lg:w-[300px] lg:shrink-0">
      <p className={HAND_TITLE}>{margin.kind === "pro" ? copy.proTitle : copy.freeTitle}</p>
      <div aria-live="polite" className="mt-3.5">
        {margin.kind === "loading" && <p className="text-muted-foreground">{copy.loading}</p>}
        {margin.kind === "unknown" && <p className="text-muted-foreground">{copy.unknown}</p>}
        {margin.kind === "expired" && <p className="font-bold text-foreground">{copy.expired}</p>}
        {margin.kind === "pro" && (
          <>
            <p className="font-bold text-foreground">{margin.line}</p>
            <p className="mt-1 text-sm text-muted-foreground">{copy.proNote}</p>
          </>
        )}
        {margin.kind === "free" && (
          <>
            <PenBoxes margin={margin} />
            <p className="mt-3.5 font-bold text-foreground">{margin.summary}</p>
            <p className="mt-1 text-sm text-muted-foreground">{copy.freeNote}</p>
          </>
        )}
      </div>
      {upsell && (
        <>
          <p className={`${HAND_TITLE} mt-10`}>{copy.moreTitle}</p>
          <p className="mt-2.5 text-sm text-foreground">{copy.more(upsell.price, siteConfig.gumroadProUrl !== null)}</p>
          <Link href={upsell.href} className={`${TEXT_LINK} inline-flex min-h-[44px] items-center font-bold text-foreground`}>
            {copy.seePro}
          </Link>
        </>
      )}
    </aside>
  );
}
