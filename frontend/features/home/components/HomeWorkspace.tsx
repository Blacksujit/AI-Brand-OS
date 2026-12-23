"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readAccount } from "@/features/auth/account";
import { FirstRun } from "@/features/home/components/FirstRun";
import { PenBox } from "@/features/home/components/PenBoxes";
import { PostShelf } from "@/features/home/components/PostShelf";
import { ProStrip } from "@/features/home/components/ProStrip";
import { freePostsLine, greetingOf, HOME_COPY, isMonday, marginOf, planViewOf } from "@/features/home/copy";
import { waitingDraft, type WaitingDraft } from "@/features/home/waitingDraft";
import { JourneyLoading, JourneyScreen, JourneySection } from "@/features/layout/JourneyScreen";
import { JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SMALL } from "@/features/layout/styles";
import { loadAccessCode } from "@/features/offer/accessCode";
import { activePersonKey } from "@/features/people/activeKey";
import { useRecentPosts } from "@/features/posts/useRecentPosts";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import { useFactVault } from "@/features/vault/useFactVault";
import { useVoiceProfile } from "@/features/voice/useVoiceProfile";
import type { FixAllowanceResponse } from "@/lib/fix/schema";
import { HOME_DRAFT_STORAGE_KEY } from "@/lib/flow/keptDraft";
import { FLOW_STORAGE_KEY } from "@/lib/flow/persist";
import { RECENT_LIMITS } from "@/lib/posts/recent";
import { weeksWritten } from "@/lib/posts/weeks";
import type { Fact } from "@/lib/vault/vault";

const copy = HOME_COPY;

function MondayCard() {
  return (
    <JourneySection title={copy.monday.eyebrow}>
      <div className={JOURNEY_SHEET}>
        <p>{copy.monday.title}</p>
        <Link href="/brief" className={JOURNEY_LINK}>
          {copy.monday.button}
        </Link>
      </div>
    </JourneySection>
  );
}

/** What is left on the plan. An unreadable count says so; no number is guessed. */
function planText(allowance: FixAllowanceResponse | null | undefined): string | null {
  const margin = marginOf(allowance);
  if (margin.kind === "unknown" || margin.kind === "expired") return copy.margin[margin.kind];
  if (margin.kind === "pro") return `${margin.line}. ${copy.margin.proNote}`;
  if (margin.kind !== "free" || allowance?.plan !== "free") return null;
  const line = freePostsLine(allowance.remaining, allowance.limit);
  return `${line.count}.${line.note ? ` ${line.note}` : ""}`;
}

/** The newest facts as a small pile of cards. */
function FactPile({ facts }: { facts: readonly Fact[] }) {
  if (facts.length === 0) return <p className="text-muted-foreground">{copy.week.noFacts}</p>;
  return (
    <ul className="flex gap-1 py-1">
      {facts.slice(0, 3).map((fact) => (
        <li key={fact.id} className="h-[72px] min-w-0 flex-1 border border-foreground bg-background p-2 font-hand text-[18px] leading-[18px] odd:-rotate-1 even:rotate-1">
          <span className="line-clamp-3 break-words">{fact.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Home (spec 039): this week's post, the weeks so far, and what is saved. Everything shown is read in the browser: this device's posts, facts, voice. */
export function HomeWorkspace() {
  // undefined = still reading; null = could not be read.
  const [allowance, setAllowance] = useState<FixAllowanceResponse | null | undefined>(undefined);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [hasCode, setHasCode] = useState(false);
  const [monday, setMonday] = useState(false);
  const [waiting, setWaiting] = useState<WaitingDraft | null>(null);

  useEffect(() => {
    const code = loadAccessCode();
    setHasCode(code !== "");
    setMonday(isMonday(new Date()));
    setWaiting(waitingDraft(tabStore(), activePersonKey(FLOW_STORAGE_KEY), activePersonKey(HOME_DRAFT_STORAGE_KEY)));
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
  const view = planViewOf(allowance, hasCode);
  const lastPost = recent.posts[0] ?? null;
  const greeting = greetingOf(firstName, firstRun);

  // This device's posts and facts decide which page this is, so neither flashes before they are read.
  if (!loaded) return <JourneyLoading />;
  if (firstRun) return <FirstRun greeting={greeting} allowance={allowance} />;

  const weeks = weeksWritten(recent.posts, new Date());
  const state = waiting ? copy.week.draft : weeks.thisWeek ? copy.week.done : copy.week.todo;
  const href = waiting ? waiting.href : weeks.thisWeek ? "/facts?add=1" : "/write";
  const written = copy.week.written(weeks.count, recent.posts.length >= RECENT_LIMITS.entries);
  const plan = planText(allowance);
  return (
    <JourneyScreen
      title={state.title}
      note={greeting}
      bird
      tabs
      dock={
        <Link href={href} className={`${LARGE_SOLID_BUTTON} w-full`}>
          {state.button}
        </Link>
      }
    >
      <div className={JOURNEY_SHEET}>
        <p className="break-words">{"line" in state ? state.line : waiting && copy.week.waiting(waiting.start, waiting.questions)}</p>
        <div className="flex min-h-[44px] items-center justify-between gap-4">
          <h2 className="font-extrabold">{copy.week.weeks}</h2>
          <p className={JOURNEY_SMALL}>{written}</p>
        </div>
        <div role="img" aria-label={written} className="flex justify-between gap-1">
          {weeks.boxes.map((box, i) => (
            <PenBox key={i} used={box === "written"} ahead={box === "ahead"} className="h-11 min-w-0 flex-[0_1_44px]" />
          ))}
        </div>
      </div>
      {view === "pro" && monday && <MondayCard />}
      <JourneySection
        title={copy.desk.facts}
        action={
          <Link href={vault.facts.length > 0 ? "/facts" : "/facts?add=1"} className={JOURNEY_LINK}>
            {vault.facts.length > 0 ? copy.desk.seeAll(vault.facts.length) : copy.week.addFact}
          </Link>
        }
      >
        <FactPile facts={vault.facts} />
      </JourneySection>
      <PostShelf posts={recent.posts} voice={voice.profile} />
      {/* Holds its place, so nothing below moves when the count arrives. */}
      <p className="mt-6 min-h-[41px] border-t border-[var(--hairline)] pt-4 text-muted-foreground">{plan}</p>
      {view === "free" && lastPost && <ProStrip post={lastPost} facts={vault.facts} />}
    </JourneyScreen>
  );
}
