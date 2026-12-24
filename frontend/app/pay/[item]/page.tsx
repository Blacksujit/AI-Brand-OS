import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUMROAD_COPY, isPayableItemId, isSoldOut, PAY_NOTICE, payableItems, seatsLine, TURN_ON_PRO, type PayableItemId } from "@/features/offer/content";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { UpiPayment } from "@/features/offer/components/UpiPayment";
import { DESK_ASIDE, DESK_COLUMNS } from "@/features/layout/styles";
import { LARGE_SOLID_BUTTON, PAGE_HEADING_SIZE, STEP_COLUMN, TEXT_BUTTON } from "@/features/redpen/styles";
import { siteConfig } from "@/lib/config/site";
import { isValidUpiId } from "@/lib/payments/upi";

interface PayPageProps {
  params: { item: string };
}

export const dynamicParams = false;

export function generateStaticParams(): Array<{ item: PayableItemId }> {
  return (Object.keys(payableItems) as PayableItemId[]).map((item) => ({
    item,
  }));
}

export function generateMetadata({ params }: PayPageProps): Metadata {
  return isPayableItemId(params.item)
    ? {
        title: `Pay for ${payableItems[params.item].name}`,
        robots: { index: false },
      }
    : {};
}

/** UPI payment page for one item (spec 04 §9). Static: the QR is rendered at build time. */
export default function PayPage({ params }: PayPageProps) {
  if (!isPayableItemId(params.item)) notFound();
  const item = payableItems[params.item];
  const upiId = siteConfig.upiId && isValidUpiId(siteConfig.upiId) ? siteConfig.upiId : null;
  const email = siteConfig.supportEmail;
  const gumroad = params.item === "pro-month" ? siteConfig.gumroadProUrl : null;

  return (
    <OfferShell>
      <section className={STEP_COLUMN}>
        <Link href="/pricing" className={`${TEXT_BUTTON} relative`}>
          Back to pricing
        </Link>
        <h1 className={`font-display uppercase mt-4 ${PAGE_HEADING_SIZE}`}>{item.name}</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{item.covers}</p>

        {params.item === "founding-pro" ? <p className="mt-3 text-base font-bold">{seatsLine()}</p> : null}

        <div className="mt-8">
          {isSoldOut(params.item) ? (
            <p className="text-muted-foreground">The founding seats are all taken. Pro for 30 days is on the pricing page.</p>
          ) : (
            <>
              <p className="mb-8 border-l-4 border-foreground pl-4 font-bold leading-relaxed">{PAY_NOTICE}</p>
              <div className={gumroad ? DESK_COLUMNS : "desk:max-w-[752px]"}>
              {gumroad ? (
                <div>
                  <h2 className="text-xl font-bold">{GUMROAD_COPY.heading}</h2>
                  <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">{GUMROAD_COPY.body}</p>
                  <a href={gumroad} target="_blank" rel="noopener noreferrer" className={`${LARGE_SOLID_BUTTON} mt-4 w-full desk:w-auto`}>
                    {GUMROAD_COPY.button}
                  </a>
                  <p className="mt-3">
                    <Link href={TURN_ON_PRO.href} className={TEXT_BUTTON}>
                      {TURN_ON_PRO.alreadyPaid}
                    </Link>
                  </p>
                </div>
              ) : null}
          {upiId ? (
            <div className={gumroad ? DESK_ASIDE : undefined}>
            {gumroad ? <p className="mb-6 text-lg font-bold leading-6">{GUMROAD_COPY.orUpi}</p> : null}
            <UpiPayment beside={gumroad !== null} item={item} upiId={upiId} payeeName={siteConfig.name} supportEmail={email} />
            </div>
          ) : email ? (
            <a
              href={`mailto:${email}?subject=${encodeURIComponent(`I want to buy ${item.name}`)}`}
              className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}
            >
              Buy by email
            </a>
          ) : (
            <p className="text-muted-foreground">Payments open soon.</p>
          )}
              </div>
            </>
          )}
        </div>
      </section>
    </OfferShell>
  );
}
