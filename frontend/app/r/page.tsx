import type { Metadata } from "next";
import Link from "next/link";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { LARGE_SOLID_BUTTON, STEP_HEADING } from "@/features/redpen/styles";
import { scoreBand } from "@/lib/roast/band";
import { isFixCard, type CardPayload } from "@/lib/roast/card";
import { SHARE_PAGE_COPY as copy } from "@/lib/roast/share";
import { readCardToken } from "@/lib/roast/signerFromEnv";

interface SharePageProps {
  searchParams: { c?: string | string[] };
}

function tokenParam(searchParams: SharePageProps["searchParams"]): string {
  const value = Array.isArray(searchParams.c) ? searchParams.c[0] : searchParams.c;
  return value ?? "";
}

function titleOf(card: CardPayload | null): string {
  if (!card) return `Specifics check: ${copy.neutralTitle.toLowerCase()}`;
  if (isFixCard(card)) return copy.fixTitle(card.s, card.a);
  return `Specifics check ${Math.round(card.s)}/100: “${card.h}”`;
}

export function generateMetadata({ searchParams }: SharePageProps): Metadata {
  const token = tokenParam(searchParams);
  const title = titleOf(readCardToken(token));
  const image = `/api/og?c=${encodeURIComponent(token)}`;
  return {
    title,
    description: copy.description,
    openGraph: { title, description: copy.description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description: copy.description, images: [image] },
  };
}

const EYEBROW = "font-hand text-2xl text-[var(--pen)]";
const DISPLAY = `font-display uppercase ${STEP_HEADING}`;

function CardView({ card }: { card: CardPayload | null }) {
  if (!card) {
    return (
      <>
        <h1 className={`${DISPLAY} text-[48px] leading-[0.95] sm:text-[72px]`}>{copy.neutralTitle}</h1>
        <p className="mt-6 text-lg text-muted-foreground">{copy.neutralLine}</p>
      </>
    );
  }
  if (isFixCard(card)) {
    return (
      <>
        <p className={EYEBROW}>{copy.fixEyebrow}</p>
        <h1 className={`${DISPLAY} mt-2 text-[44px] leading-[0.95] sm:text-[64px]`}>{copy.fixScore(card.s, card.a)}</h1>
        <div className="ruled-sheet mt-8 px-6 py-4">
          {/* Line height stays the sheet's, so each line sits on a rule. */}
          <p className="text-sm leading-[var(--sheet-line)] text-muted-foreground">{copy.cutLabel}</p>
          <ul>
            {card.x.map((phrase) => (
              <li key={phrase} className="text-lg leading-[var(--sheet-line)]">
                <span className="pen-strike">{phrase}</span>
              </li>
            ))}
          </ul>
        </div>
      </>
    );
  }
  return (
    <>
      <p className={EYEBROW}>{copy.scoreEyebrow}</p>
      <p className="mt-4 font-display text-[96px] leading-none text-foreground">
        {Math.round(card.s)}
        <span className="text-3xl text-muted-foreground">/100</span>
      </p>
      <p className="mt-2 font-hand text-2xl text-[var(--pen)]">{scoreBand(card.s).title}</p>
      <h1 className={`${STEP_HEADING} mt-4 text-3xl font-bold leading-tight`}>“{card.h}”</h1>
    </>
  );
}

/** Landing page for shared links: shows the card, then sends the visitor to check their own post. */
export default function SharePage({ searchParams }: SharePageProps) {
  const card = readCardToken(tokenParam(searchParams));
  return (
    <OfferShell place="landing">
      <div className="mx-auto w-full max-w-2xl px-6 pb-20 pt-10 sm:pt-16">
        <CardView card={card} />
        <Link href="/" className={`${LARGE_SOLID_BUTTON} mt-10 w-full sm:w-auto`}>
          {copy.cta}
        </Link>
        <p className="mt-3 text-sm text-muted-foreground">{copy.ctaNote}</p>
      </div>
    </OfferShell>
  );
}
