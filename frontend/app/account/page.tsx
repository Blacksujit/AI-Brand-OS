import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signedInEmail } from "@/app/api/_shared/authServer";
import { AccountSync } from "@/features/auth/components/AccountSync";
import { ACCOUNT_COPY as copy } from "@/features/auth/copy";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { ACTION_ROW, LARGE_SOLID_BUTTON, PAGE_HEADING_SIZE, STEP_COLUMN, STEP_HEADING, TEXT_BUTTON } from "@/features/redpen/styles";

export const metadata: Metadata = { title: "Account", robots: { index: false } };
export const dynamic = "force-dynamic";

interface AccountPageProps {
  searchParams: Promise<{ signed_in?: string | string[] }>;
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const email = await signedInEmail();
  if (!email) redirect("/login");
  // Set only by /auth/callback (lib/auth/redirects), so the welcome line shows right after Google, not on later visits.
  const justSignedIn = (await searchParams).signed_in !== undefined;
  return (
    <OfferShell>
      <div className={STEP_COLUMN}>
        <h1 className={`font-display uppercase ${STEP_HEADING} ${PAGE_HEADING_SIZE}`}>{copy.title}</h1>
        {justSignedIn && (
          <p role="status" className="mt-6 text-lg font-bold text-foreground">
            {copy.welcome}
          </p>
        )}
        <div className={`${justSignedIn ? "mt-2" : "mt-6"} flex flex-wrap items-center gap-x-6`}>
          <p className="text-lg text-muted-foreground">
            {copy.signedInAs} <strong className="break-all text-foreground">{email}</strong>
          </p>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className={TEXT_BUTTON}>
              {copy.signOut}
            </button>
          </form>
        </div>
        <div className={ACTION_ROW}>
          <Link href="/home" className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
            {copy.openWorkspace}
          </Link>
          <Link href="/brief" className={TEXT_BUTTON}>
            {copy.openBrief}
          </Link>
        </div>
        <p className="mt-10 max-w-[52ch] text-muted-foreground">{copy.note}</p>
        <AccountSync />
      </div>
    </OfferShell>
  );
}
