"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BRIEF_DRAFT_STORAGE_KEY, parseBriefDraft, toBriefDraft, type BriefDraft } from "@/lib/brief/draft";
import { pickBriefQuestions, type BriefQuestion } from "@/lib/brief/questions";
import type { BriefResponse } from "@/lib/brief/schema";
import { BRIEF_QUESTIONS } from "@/lib/prompts/brief";
import { LocalJsonStore, type JsonStore } from "@/lib/storage/local";
import { selectFacts, toRewriteFacts } from "@/lib/vault/select";
import { VAULT_LIMITS, type AskedAnswer, type Fact } from "@/lib/vault/vault";
import { promptExemplars } from "@/lib/voice/fingerprint";
import { DEFAULT_VOICE_METRICS } from "@/lib/voice/metrics";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";
import { writeBrief } from "@/features/brief/api";
import { BRIEF_COPY, BRIEF_LOADING_LINES } from "@/features/brief/copy";
import { briefView, showsProOffer } from "@/features/brief/briefAccess";
import { BriefLockedPreview } from "@/features/brief/components/BriefLockedPreview";
import { BriefQuestions } from "@/features/brief/components/BriefQuestions";
import { loadAccessCode, saveAccessCode } from "@/features/offer/accessCode";
import { Paywall } from "@/features/redpen/components/Paywall";
import { RewriteResult } from "@/features/redpen/components/RewriteResult";
import { INK_ALERT, LABEL, PAGE_HEADING_SIZE, TEXT_BUTTON } from "@/features/redpen/styles";
import { scrollToRef, useLoadingLine } from "@/features/redpen/ui";
import { LOADING_LINE_INTERVAL_MS } from "@/features/roast/copy";
import { VaultSavePrompt } from "@/features/vault/components/VaultSavePrompt";
import { activePersonKey } from "@/features/people/activeKey";
import { useFactVault } from "@/features/vault/useFactVault";
import { VoiceSheet } from "@/features/voice/components/VoiceSheet";
import { PeopleBar } from "@/features/people/components/PeopleBar";
import { usePeople } from "@/features/people/usePeople";
import { useVoiceProfile } from "@/features/voice/useVoiceProfile";

/** A written post with exactly what was sent for it, so sources and saving don't follow later typing. */
interface WrittenBrief {
  result: BriefResponse;
  text: string;
  answers: AskedAnswer[];
  facts: Fact[];
}


/** This tab only: the answers go when the tab closes. Null when the browser blocks storage. */
function openDraftStore(): JsonStore<BriefDraft> | null {
  try {
    return new LocalJsonStore(window.sessionStorage, activePersonKey(BRIEF_DRAFT_STORAGE_KEY), (raw) => parseBriefDraft(raw, BRIEF_QUESTIONS));
  } catch {
    return null;
  }
}

function Intro({ proOffer }: { proOffer: boolean }) {
  return (
    <div className="max-w-3xl">
      {/* As tall as the link in it, so the heading stays put when the Pro offer appears. */}
      <p className="flex min-h-[44px] flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:min-h-[28px]">
        <span className="font-bold text-foreground">{BRIEF_COPY.label}</span>
        {proOffer && (
          <>
            <span className={LABEL}>{BRIEF_COPY.proLabel}</span>
            <Link href="/pricing" className={TEXT_BUTTON}>
              {BRIEF_COPY.proLink}
            </Link>
          </>
        )}
      </p>
      <h1 className={`font-display uppercase mt-4 text-foreground ${PAGE_HEADING_SIZE}`}>
        {BRIEF_COPY.title} <span className="whitespace-nowrap">{BRIEF_COPY.titleEnd}</span>
      </h1>
      <p className="mt-5 max-w-[60ch] text-lg text-muted-foreground">{BRIEF_COPY.body}</p>
      <p className="mt-2 max-w-[60ch] text-sm text-muted-foreground">{BRIEF_COPY.anyDay}</p>
    </div>
  );
}

/** The Monday brief: three questions, then one post (spec 004). The server decides who has Pro; this only asks for the code. */
export function BriefFlow() {
  const [accessCode, setAccessCode] = useState("");
  const [codeRead, setCodeRead] = useState(false);
  const [questions, setQuestions] = useState<BriefQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [written, setWritten] = useState<WrittenBrief | null>(null);
  const [paywall, setPaywall] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const people = usePeople();
  const vault = useFactVault(accessCode !== "");
  const voice = useVoiceProfile(accessCode !== "");
  const loadingLine = useLoadingLine(busy, BRIEF_LOADING_LINES, LOADING_LINE_INTERVAL_MS);
  const topRef = useRef<HTMLDivElement>(null);
  const paywallRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef<JsonStore<BriefDraft> | null>(null);

  useEffect(() => {
    setAccessCode(loadAccessCode().trim());
    setCodeRead(true);
  }, []);
  const view = briefView(codeRead, accessCode);

  // Picked once, when the saved facts are known: saving answers later must not swap the questions on screen (US3 #2).
  useEffect(() => {
    if (!vault.loaded || questions) return;
    draftRef.current = openDraftStore();
    const draft = draftRef.current?.load();
    if (draft) {
      setQuestions(draft.questionIds.flatMap((id) => BRIEF_QUESTIONS.find((q) => q.id === id) ?? []));
      setAnswers(draft.answers);
      return;
    }
    setQuestions(pickBriefQuestions(BRIEF_QUESTIONS, vault.facts));
  }, [vault.loaded, vault.facts, questions]);

  function setAnswer(id: string, text: string): void {
    const next = { ...answers, [id]: text };
    setAnswers(next);
    const draft = toBriefDraft(questions ?? [], next);
    if (draft) draftRef.current?.save(draft);
    else draftRef.current?.clear();
  }

  function openPaywall(message: string | null): void {
    setError(message);
    setPaywall(true);
    scrollToRef(paywallRef);
  }

  async function write(code: string): Promise<void> {
    if (!questions || busy) return;
    if (!code) return openPaywall(null);
    const asked = questions.map(({ id, ask }) => ({ id, ask, answer: (answers[id] ?? "").trim() }));
    const facts = selectFacts(vault.facts, asked.map((a) => a.answer).join("\n"), VAULT_LIMITS.perRequest, VOICE_STOPWORDS);
    setBusy(true);
    setError(null);
    const outcome = await writeBrief({
      answers: asked.map(({ id, answer }) => ({ id, answer })),
      accessCode: code,
      voice: voice.profile
        ? { exemplars: promptExemplars(voice.profile, DEFAULT_VOICE_METRICS), stats: voice.profile.stats }
        : undefined,
      facts: facts.length > 0 ? toRewriteFacts(facts) : undefined,
    });
    setBusy(false);
    if (!outcome.ok) {
      if (outcome.error === "pro" || outcome.error === "quota") openPaywall(outcome.message);
      else setError(outcome.message);
      return;
    }
    saveAccessCode(code);
    draftRef.current?.clear();
    setAccessCode(code);
    setPaywall(false);
    setWritten({ result: outcome.data, text: outcome.data.post, answers: asked, facts });
    scrollToRef(resultRef);
  }

  function startAnother(): void {
    setQuestions(pickBriefQuestions(BRIEF_QUESTIONS, vault.facts));
    setAnswers({});
    draftRef.current?.clear();
    setWritten(null);
    setPaywall(false);
    setError(null);
    scrollToRef(topRef);
  }

  return (
    <section className="theme-paper bg-background text-foreground">
      <div ref={topRef} className="mx-auto max-w-5xl scroll-mt-8 px-6 pb-20 pt-10 sm:pt-16">
        <div className="mb-8 empty:hidden">
          <PeopleBar people={people} canAdd={accessCode !== ""} />
        </div>
        <Intro proOffer={showsProOffer(view)} />

        {/* Holds the space while the saved facts are read, so nothing below jumps. */}
        <div className="mt-10 min-h-[480px]">
          {/* A typed code opens the form for this visit only; write() saves it once the server accepts it. */}
          {view === "locked" && <BriefLockedPreview onUseCode={setAccessCode} />}
          {view === "live" && questions && (
            <BriefQuestions
              questions={questions}
              answers={answers}
              onAnswer={setAnswer}
              onSubmit={() => void write(accessCode)}
              busy={busy}
              hasVoice={voice.profile !== null}
              quiet={written !== null || paywall}
            />
          )}

          {paywall && (
            <div ref={paywallRef} className="mt-10 scroll-mt-6">
              <Paywall
                initialCode={accessCode}
                onUseCode={(code) => void write(code)}
                busy={busy}
                error={error}
                copy={BRIEF_COPY.paywall}
              />
            </div>
          )}
          <p aria-live="polite" className="mt-4 min-h-6 text-muted-foreground">
            {loadingLine}
          </p>
          {error && !paywall && (
            <p role="alert" className={INK_ALERT}>
              {error}
            </p>
          )}
        </div>

        <div ref={resultRef} className="scroll-mt-8">
          {written && (
            <div className="mt-10">
              <RewriteResult
                result={written.result}
                text={written.text}
                onTextChange={(text) => setWritten((current) => current && { ...current, text })}
                paid
                answers={written.answers}
                facts={written.facts}
                copy={BRIEF_COPY.result}
              />
              <div className="mt-8">
                <VaultSavePrompt
                  savedFor={written.result}
                  onSave={() => vault.saveAnswers(written.answers)}
                  storageRefused={vault.storageRefused}
                />
              </div>
              <button type="button" onClick={startAnother} disabled={busy} className={`${TEXT_BUTTON} mt-8`}>
                {BRIEF_COPY.again}
              </button>
            </div>
          )}
        </div>

        {view === "live" && (
          <div className="mt-14">
            <VoiceSheet
              profile={voice.profile}
              maxPosts={voice.maxPosts}
              onSave={voice.save}
              onRemove={voice.clear}
              onRewriteInVoice={
                written && voice.profile && !written.result.voiced ? () => void write(accessCode) : undefined
              }
              busy={busy}
            />
          </div>
        )}
      </div>
    </section>
  );
}
