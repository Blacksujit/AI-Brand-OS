import { OfferShell } from "@/features/offer/components/OfferShell";
import { RedPenFlow } from "@/features/redpen/components/RedPenFlow";

/** The homepage is only the flow (DESIGN.md: no pricing or marketing sections on the homepage). */
export function OfferPage() {
  return (
    <OfferShell>
      <RedPenFlow />
    </OfferShell>
  );
}
