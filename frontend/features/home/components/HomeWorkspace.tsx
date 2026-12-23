"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readAccount } from "@/features/auth/account";
import { Desk } from "@/features/home/components/Desk";
import { DraftBox } from "@/features/home/components/DraftBox";
import { FirstRun } from "@/features/home/components/FirstRun";
import { PlanMargin } from "@/features/home/components/PlanMargin";
import { ProStrip } from "@/features/home/components/ProStrip";
import { greetingOf, HOME_COPY, isMonday, marginOf, planViewOf } from "@/features/home/copy";
import { loadAccessCode } from "@/features/offer/accessCode";
import { proPlan } from "@/features/offer/content";
import { useRecentPosts } from "@/features/posts/useRecentPosts";
import { LARGE_SOLID_BUTTON, PAGE_HEADING_SIZE, STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";
import { useFactVault } from "@/features/vault/useFactVault";
import { useVoiceProfile } from "@/features/voice/useVoiceProfile";
import type { FixAllowanceResponse } from "@/lib/fix/schema";

const copy = HOME_COPY;

function MondayCard() {
  return (
    <section aria-labelledby="monday-title" className="mt-10 border border-foreground bg-[var(--sheet)] p-6 sm:p-8">
      <p className="font-hand text-2xl text-[var(--pen)]">{copy.monday.eyebrow}</p>
      <h2 id="monday-title" className="mt-1 font-display text-3xl uppercase text-foreground">
        {copy.monday.title}
      </h2>
      <Link href="/brief" className={`${LARGE_SOLID_BUTTON} mt-5 w-full sm:w-auto`}>
        {copy.monday.button}
      </Link>
      <p className="mt-3 text-sm text-muted-foreground">{copy.monday.orPost}</p>
    </section>
  );
}

/** The signed-in workspace (spec 036 S4). Everything shown is read in the browser: this device's posts, facts, voice. */
export function HomeWorkspace() {
  // undefined = still reading; null = could not be read.
  const [allowance, setAllowance] = useState<FixAllowanceResponse | null | undefined>(undefined);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [hasCode, setHasCode] = useState(false);
  const [monday, setMonday] = useState(false);

  useEffect(() => {
    const code = loadAccessCode();
    setHasCode(code !== "");
    setMonday(isMonday(new Date()));
    let live = true;
    // The server page already checked the session. A "signed out" here (an expired token, a Supabase blip) does not
    // redirect: /login would send a server-signed-in visitor straight back, and a loop is worse than a missing name.
    readAccount(fetch, code).then((account) => {
      if (!live) return;
      setFirstName(account.signedIn ? account.firstName : null);
      setAllowance(account.signedIn ? account.allowance : null);
    });
    return () => {
      live = false;
    };
  }, []);

  const recent = useRecentPosts();
  const vault = useFactVault(hasCode);
  const voice = useVoiceProfile(hasCode);

  const loaded = recent.loaded && vault.loaded;
  const firstRun = loaded && recent.posts.length === 0 && vault.facts.length === 0;
  const margin = marginOf(allowance);
  const view = planViewOf(allowance, hasCode);
  const lastPost = recent.posts[0] ?? null;
  const upsell = view === "free" ? { price: proPlan.price.inr, href: lastPost ? "#pro" : "/pricing" } : null;
  const greeting = greetingOf(firstName, firstRun);

  // This device's posts and facts decide which page this is, so neither flashes before they are read.
  if (!loaded) return <div className={`${STEP_COLUMN} min-h-[60vh]`} aria-busy="true" />;

  if (firstRun) {
    return (
      <div className={STEP_COLUMN}>
        <FirstRun greeting={greeting} allowance={allowance} />
      </div>
    );
  }

  return (
    <div className={STEP_COLUMN}>
      <div className="flex flex-col gap-12 lg:flex-row lg:gap-16">
        <div className="min-w-0 flex-1">
          {greeting && <p className="font-hand text-3xl text-[var(--pen)]">{greeting}</p>}
          <h1 className={`mt-2 font-display uppercase ${STEP_HEADING} ${PAGE_HEADING_SIZE} text-balance`}>{copy.title}</h1>
          {view === "pro" && monday && <MondayCard />}
          <DraftBox />
        </div>
        <PlanMargin margin={margin} upsell={upsell} />
      </div>
      <Desk loaded={loaded} posts={recent.posts} facts={vault.facts} voice={voice.profile} />
      {view === "free" && lastPost && <ProStrip post={lastPost} facts={vault.facts} />}
    </div>
  );
}
