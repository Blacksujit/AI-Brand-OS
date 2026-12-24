import type { Metadata } from "next";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { TurnOnPro } from "@/features/pro/components/TurnOnPro";
import { TURN_ON_COPY } from "@/features/pro/copy";

export const metadata: Metadata = { title: TURN_ON_COPY.title, robots: { index: false } };

/** Open even while the waitlist is on: someone who paid must be able to use their key (spec 037). */
export default function TurnOnProPage() {
  return (
    <OfferShell place="app">
      <TurnOnPro />
    </OfferShell>
  );
}
