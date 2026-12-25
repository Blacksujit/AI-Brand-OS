import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signedInEmail } from "@/app/api/_shared/authServer";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { SyncMount } from "@/features/sync/components/SyncMount";
import { FactsScreen } from "@/features/vault/components/FactsScreen";

export const metadata: Metadata = { title: "Facts", robots: { index: false } };
export const dynamic = "force-dynamic";

interface FactsPageProps {
  searchParams: { add?: string | string[] };
}

/** Everything saved about the author's work (spec 039). `?add=1` opens the form. Signed out goes to sign-in and comes back here. */
export default async function FactsPage({ searchParams }: FactsPageProps) {
  const adding = searchParams.add === "1";
  const email = await signedInEmail();
  if (!email) redirect(`/login?next=${encodeURIComponent(adding ? "/facts?add=1" : "/facts")}`);
  return (
    <OfferShell place="journey">
      <SyncMount />
      <FactsScreen startAdding={adding} />
    </OfferShell>
  );
}
