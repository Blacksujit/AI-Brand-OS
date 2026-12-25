import { cookies } from "next/headers";
import { InviteGate } from "@/features/invite/components/InviteGate";
import { OfferPage } from "@/features/offer/components/OfferPage";
import { SyncMount } from "@/features/sync/components/SyncMount";
import { hasValidInvite, INVITE_COOKIE, parseInviteCodes } from "@/lib/invite/invite";

// Reads the cookie, so this page is rendered per visit. Home stays static.
export const dynamic = "force-dynamic";

/** The product itself. While WAITLIST_ONLY is on, only a visitor with a valid access code gets in (spec 018 R2). */
export default function Try() {
  if (process.env.WAITLIST_ONLY !== "true") return <Synced />;
  const open = hasValidInvite(cookies().get(INVITE_COOKIE)?.value, parseInviteCodes(process.env.INVITE_CODES), process.env.QUOTA_HASH_SECRET?.trim() ?? "");
  return open ? <Synced /> : <InviteGate />;
}

function Synced() {
  return (
    <>
      <SyncMount />
      <OfferPage place="journey" />
    </>
  );
}
