import type { Metadata } from "next";
import { BriefFlow } from "@/features/brief/components/BriefFlow";
import { SyncMount } from "@/features/sync/components/SyncMount";
import { OfferShell } from "@/features/offer/components/OfferShell";

export const metadata: Metadata = {
  title: "Monday brief",
  description: "Answer three questions about your week and get one post, written from your answers.",
};

export default function BriefPage() {
  return (
    <OfferShell>
      <SyncMount />
      <BriefFlow />
    </OfferShell>
  );
}
