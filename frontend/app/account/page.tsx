import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signedInEmail } from "@/app/api/_shared/authServer";
import { AccountSync } from "@/features/auth/components/AccountSync";
import { ACCOUNT_COPY as copy } from "@/features/auth/copy";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { LARGE_SOLID_BUTTON, STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";

export const metadata: Metadata = { title: "Account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const email = await signedInEmail();
  if (!email) redirect("/login");
  return (
    <OfferShell>
      <div className={STEP_COLUMN}>
        <h1 className={`font-display uppercase ${STEP_HEADING} text-[54px] leading-[0.92] sm:text-[72px]`}>{copy.title}</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          {copy.signedInAs} <strong className="text-foreground">{email}</strong>
        </p>
        <p className="mt-4 max-w-[52ch] text-muted-foreground">{copy.note}</p>
        <AccountSync />
        <form action="/api/auth/logout" method="post" className="mt-8">
          <button type="submit" className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
            {copy.signOut}
          </button>
        </form>
      </div>
    </OfferShell>
  );
}
