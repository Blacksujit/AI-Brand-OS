import { OfferShell } from "@/features/offer/components/OfferShell";
import { StepFlow } from "@/features/redpen/components/StepFlow";
import { FREE_REWRITES } from "@/lib/fix/freeRewrites";
import type { HeaderPlace } from "@/features/auth/headerItems";

/**
 * The flow (DESIGN.md: no pricing or marketing sections on the homepage). `/` is the landing page;
 * `/try` is the product itself, so it passes "app" and a signed-in user keeps the workspace tabs there.
 */
export function OfferPage({ place = "landing" }: { place?: HeaderPlace }) {
  return (
    <OfferShell place={place}>
      <StepFlow free={FREE_REWRITES} />
    </OfferShell>
  );
}
