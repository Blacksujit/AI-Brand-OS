import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isPayableItemId, payableItems, type PayableItemId } from "@/features/offer/content";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { UpiPayment } from "@/features/offer/components/UpiPayment";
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

  return (
    <OfferShell>
      <section className="mx-auto max-w-3xl px-6 py-16">
        <Link href="/pricing" className="text-sm text-muted-foreground underline underline-offset-4">
          Back to pricing
        </Link>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{item.name}</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{item.covers}</p>

        <div className="mt-10">
          {upiId ? (
            <UpiPayment item={item} upiId={upiId} payeeName={siteConfig.name} supportEmail={email} />
          ) : email ? (
            <a
              href={`mailto:${email}?subject=${encodeURIComponent(`I want to buy ${item.name}`)}`}
              className="inline-flex items-center justify-center rounded-[4px] border border-foreground px-7 py-3 font-bold"
            >
              Buy by email
            </a>
          ) : (
            <p className="text-muted-foreground">Payments open soon.</p>
          )}
        </div>
      </section>
    </OfferShell>
  );
}
