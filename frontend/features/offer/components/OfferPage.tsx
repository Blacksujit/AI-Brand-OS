import { OfferShell } from "@/features/offer/components/OfferShell";
import { StepFlow } from "@/features/redpen/components/StepFlow";

/** The homepage is only the flow (DESIGN.md: no pricing or marketing sections on the homepage). */
export function OfferPage() {
  return (
    <OfferShell place="landing">
      <StepFlow />
    </OfferShell>
  );
}
