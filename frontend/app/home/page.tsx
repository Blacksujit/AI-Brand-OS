import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signedInEmail } from "@/app/api/_shared/authServer";
import { HomeWorkspace } from "@/features/home/components/HomeWorkspace";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { SyncMount } from "@/features/sync/components/SyncMount";

export const metadata: Metadata = { title: "Home", robots: { index: false } };
export const dynamic = "force-dynamic";

/** The signed-in workspace (spec 036 S4). Signed out goes to sign-in and comes back here. */
export default async function HomePage() {
  const email = await signedInEmail();
  if (!email) redirect("/login?next=/home");
  return (
    <OfferShell place="journey">
      <SyncMount />
      <HomeWorkspace />
    </OfferShell>
  );
}
