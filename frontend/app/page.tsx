import { SignedInToWorkspace } from "@/features/auth/components/SignedInToWorkspace";
import { OfferPage } from "@/features/offer/components/OfferPage";
import { WaitlistPage } from "@/features/waitlist/components/WaitlistPage";

// Chosen at build time, so Home stays a static page on the CDN. A Netlify setting only applies after a new build anyway.

export default function Home() {
  if (process.env.WAITLIST_ONLY === "true") return <WaitlistPage />;
  return (
    <>
      <SignedInToWorkspace />
      <OfferPage />
    </>
  );
}
