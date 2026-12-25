import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signedInEmail } from "@/app/api/_shared/authServer";
import { WriteScreen } from "@/features/home/components/WriteDesk";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { SyncMount } from "@/features/sync/components/SyncMount";

export const metadata: Metadata = { title: "Write", robots: { index: false } };
export const dynamic = "force-dynamic";

/** The desk where a post starts (spec 039). Signed out goes to sign-in and comes back here. */
export default async function WritePage() {
  const email = await signedInEmail();
  if (!email) redirect("/login?next=/write");
  return (
    <OfferShell place="journey">
      <SyncMount />
      <WriteScreen />
    </OfferShell>
  );
}
