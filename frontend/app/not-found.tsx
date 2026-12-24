import type { Metadata } from "next";
import Link from "next/link";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { LARGE_SOLID_BUTTON, PAGE_HEADING_SIZE, STEP_COLUMN } from "@/features/redpen/styles";

export const metadata: Metadata = { title: "Page not found" };

/** A wrong or old address: say so and lead back in. "/" sends someone signed in to their workspace. */
export default function NotFound() {
  return (
    <OfferShell>
      <div className={STEP_COLUMN}>
        <h1 className={`font-display uppercase ${PAGE_HEADING_SIZE}`}>This page is blank.</h1>
        <p className="mt-4 text-lg text-muted-foreground">The address is wrong, or the page has moved.</p>
        <Link href="/" className={`${LARGE_SOLID_BUTTON} mt-6 w-full desk:w-auto`}>
          Go to Plainspoke
        </Link>
      </div>
    </OfferShell>
  );
}
