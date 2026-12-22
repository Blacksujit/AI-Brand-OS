import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signedInEmail } from "@/app/api/_shared/authServer";
import { AccountSync } from "@/features/auth/components/AccountSync";
import { ACCOUNT_COPY as copy } from "@/features/auth/copy";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { LARGE_SOLID_BUTTON, OUTLINE_BUTTON, STEP_COLUMN, STEP_HEADING, TEXT_LINK } from "@/features/redpen/styles";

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
        <h1 className={`font-display uppercase ${STEP_HEADING} text-[54px] leading-[0.92] sm:text-[72px]`}>{copy.title}</h1>
        {justSignedIn && (
          <p role="status" className="mt-6 text-lg font-bold text-foreground">
            {copy.welcome}
          </p>
        )}
        <p className={`${justSignedIn ? "mt-2" : "mt-6"} text-lg text-muted-foreground`}>
          {copy.signedInAs} <strong className="break-all text-foreground">{email}</strong>
        </p>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Link href="/home" className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
            {copy.openWorkspace}
          </Link>
          <Link href="/brief" className={`${TEXT_LINK} inline-flex min-h-[44px] items-center justify-center text-base`}>
            {copy.openBrief}
          </Link>
        </div>
        <p className="mt-10 max-w-[52ch] text-muted-foreground">{copy.note}</p>
        <AccountSync />
        <form action="/api/auth/logout" method="post" className="mt-8">
          <button type="submit" className={`${OUTLINE_BUTTON} w-full sm:w-auto`}>
            {copy.signOut}
          </button>
        </form>
      </div>
    </OfferShell>
  );
}
