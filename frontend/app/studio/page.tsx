import type { Metadata } from "next";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { Studio } from "@/features/studio/components/Studio";

export const metadata: Metadata = {
  title: "Post Studio",
  description: "Paste how you write and what you shipped. Get three posts in your voice.",
};

/** The original Post Studio, kept at its own URL so existing links keep working. */
export default function StudioPage() {
  return (
    <OfferShell paper={false}>
      <Studio />
    </OfferShell>
  );
}
