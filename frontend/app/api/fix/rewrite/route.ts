import { withModelBudget } from "@/app/api/_shared/quotaStore";
import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/http/clientIp";
import { gatePost, type NotAPostResponse } from "@/app/api/_shared/gateResponse";
import { isBusy } from "@/lib/llm/busy";
import { DailyLimitError } from "@/lib/llm/types";
import { modelDeadline } from "@/lib/llm/deadline";
import { createRewriteLlmFromEnv } from "@/lib/llm/fromEnv";
import { FREE_REWRITES, fixQuota } from "@/app/api/_shared/fixQuota";
import { CODE_CHECK_UNAVAILABLE } from "@/lib/access/gumroad";
import type { CodeStatus } from "@/lib/studio/quota";
import { authEnv, supabaseFor, verifiedUserId, type AuthSession } from "@/app/api/_shared/authServer";
import { FixCoach } from "@/lib/fix/coach";
import { voiceCheckFor } from "@/lib/fix/voiceCheck";
import { rewritePromptVersion } from "@/lib/prompts/fix";
import { PRO_CHANNELS } from "@/lib/prompts/channels";
import {
  fixRewriteRequestSchema,
  fixStartRequestSchema,
  type FixAnswer,
  type FixErrorResponse,
  type FixRewriteResponse,
} from "@/lib/fix/schema";
import { BriefCoach } from "@/lib/brief/coach";
import { BRIEF_MESSAGES } from "@/lib/brief/copy";
import { START_MIN_PARAGRAPHS, START_QUESTIONS, START_SYSTEM_PROMPT, startPromptVersion, type StartId } from "@/lib/prompts/start";
import { startAnswers, startWordsMissing } from "@/lib/start/start";
import { slopReport } from "@/lib/roast/score";
import { fixShare } from "@/lib/roast/fixCard";
import { createCardSignerFromEnv } from "@/lib/roast/signerFromEnv";
import { freeAllowance } from "@/lib/vault/select";
import { SOURCE_LEXICON } from "@/lib/sources/defaults";

export const runtime = "nodejs";
// REWRITE_TIME in lib/llm/fromEnv.ts must fit in this, with 1 s each to reserve and give back a fix.
export const maxDuration = 30;

function fail(status: number, body: FixErrorResponse): NextResponse<FixErrorResponse> {
  return NextResponse.json(body, { status });
}

/** What the post is written from: a draft and answers about it, or a start card's answers alone. */
type Source = { kind: "draft"; post: string; answers: FixAnswer[] } | { kind: "start"; start: StartId; answers: FixAnswer[] };

function parseRequest(body: unknown) {
  if (typeof body === "object" && body !== null && "start" in body) {
    const parsed = fixStartRequestSchema.safeParse(body);
    if (!parsed.success) return parsed;
    const { start, answers, ...writer } = parsed.data;
    const source: Source = { kind: "start", start, answers: startAnswers(start, answers) };
    return { success: true as const, source, writer };
  }
  const parsed = fixRewriteRequestSchema.safeParse(body);
  if (!parsed.success) return parsed;
  const { post, answers, ...writer } = parsed.data;
  const source: Source = { kind: "draft", post, answers };
  return { success: true as const, source, writer };
}

type RewriteReply = NextResponse<FixRewriteResponse | FixErrorResponse | NotAPostResponse>;
/** Rewrites a post with only the author's facts. Takes one fix, given back when the rewrite fails. */
export async function POST(request: NextRequest): Promise<RewriteReply> {
  const startedAt = Date.now();
  const env = authEnv();
  const session = env ? supabaseFor(request, env) : null;
  const response = await rewrite(request, session, startedAt);
  // Keeps a session Supabase refreshed while checking it.
  return session ? session.apply(response) : response;
}

async function rewrite(request: NextRequest, session: AuthSession | null, startedAt: number): Promise<RewriteReply> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = parseRequest(body);
  if (!parsed.success) {
    return fail(400, { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid request." });
  }
  const { source, writer } = parsed;
  const { accessCode, voice, facts: sentFacts = [] } = writer;
  const given = source.answers.map(({ answer }) => answer).filter((answer) => answer !== "");
  if (source.kind === "start" && startWordsMissing(given) > 0) {
    return fail(400, { error: "validation", message: BRIEF_MESSAGES.thin });
  }

  // Junk never reaches the model or the fix quota (spec 002 FR-007).
  const { refusal, reason, scorable } = gatePost(source.kind === "draft" ? source.post : given.join("\n"), "rewrite");
  // The gate's own message is about a pasted draft.
  if (refusal && source.kind === "start") return fail(422, { error: "validation", message: BRIEF_MESSAGES[reason === "abuse" ? "abuse" : "junk"] });
  if (refusal) return refusal;

  let codeStatus: CodeStatus | null = null;
  try {
    codeStatus = accessCode ? await fixQuota.checkCode(accessCode) : null;
  } catch (error: unknown) {
    console.error(`[fix/rewrite] code check failed: ${error instanceof Error ? error.message : "unknown"}`);
    return fail(503, { error: "unavailable", message: CODE_CHECK_UNAVAILABLE });
  }
  if (codeStatus === "unknown") {
    return fail(400, { error: "code", reason: "unknown", message: "That access code isn't valid. Copy it again from Gumroad or the email we sent you." });
  }
  if (codeStatus === "expired") {
    return fail(402, {
      error: "code",
      reason: "expired",
      message: "This code's Pro period has ended. Pay for another to keep fixing posts.",
    });
  }
  const pro = codeStatus === "valid";
  // Free rewrites use at most the free vault size, whatever the browser sent (spec 001 FR-011).
  const facts = freeAllowance(sentFacts, pro);

  // Pro counts per code; free counts per signed-in account, so a new address never brings new rewrites.
  let subject = clientIp(request, process.env.EDGE_SECRET);
  if (!pro) {
    if (!session) {
      return fail(503, { error: "unavailable", message: "Sign-in is offline right now, so free posts are too. Try again soon." });
    }
    const id = await verifiedUserId(session);
    if (!id) {
      return fail(401, { error: "signin", message: `Sign in with Google to get ${FREE_REWRITES} free posts.` });
    }
    subject = `user:${id}`;
  }
  const fix = await fixQuota.reserve(subject, accessCode);
  if (!fix.allowed && pro) {
    return fail(402, {
      error: "code",
      reason: "used_up",
      // A code's fixes never reset (QuotaGuard counts per code): another payment brings another code.
      message: "You've used every post on this code. Need more? Pay for another period to get a new code.",
    });
  }
  if (!fix.allowed) {
    return fail(402, { error: "quota", remaining: 0, message: `You've used your ${FREE_REWRITES} free posts. Pro gives you 200 a month.` });
  }

  const llm = withModelBudget(
    createRewriteLlmFromEnv((message) => console.warn(`[fix/rewrite] ${message}`), modelDeadline(startedAt)),
  );
  if (!llm) {
    await fix.release();
    return fail(503, { error: "unavailable", message: "The rewriter is offline right now. Try again soon." });
  }

  const voiceCheck = voiceCheckFor(voice);

  try {
    const options = { channels: pro ? PRO_CHANNELS : [], voice: voiceCheck, facts };
    const outcome =
      source.kind === "draft"
        ? await new FixCoach(llm, SOURCE_LEXICON).rewrite(source.post, source.answers, options)
        : await new BriefCoach(llm, SOURCE_LEXICON, undefined, {
            system: START_SYSTEM_PROMPT,
            questions: START_QUESTIONS[source.start],
            minParagraphs: START_MIN_PARAGRAPHS,
          }).write(source.answers, options);
    // No false 0 → 0 for a post the English-only score can't read (spec 002 US4); quota is charged as usual.
    const beforeReport = scorable && source.kind === "draft" ? slopReport(source.post) : null;
    const afterReport = scorable ? slopReport(outcome.post) : null;
    return NextResponse.json({
      post: outcome.post,
      before: beforeReport?.score ?? null,
      after: afterReport?.score ?? null,
      share: beforeReport && afterReport ? fixShare(createCardSignerFromEnv(), beforeReport, afterReport) : null,
      unsupported: outcome.unsupported,
      sentences: outcome.sentences,
      names: outcome.names,
      remaining: fix.remaining,
      versions: outcome.versions,
      locked: pro ? [] : [...PRO_CHANNELS],
      voiced: voiceCheck !== undefined,
      baseline: voiceCheck?.baseline ?? null,
      promptVersion: (source.kind === "draft" ? rewritePromptVersion : startPromptVersion)({
        voiced: voiceCheck !== undefined,
        withFacts: facts.length > 0,
      }),
    });
  } catch (error: unknown) {
    await fix.release();
    console.error(`[fix/rewrite] model failed: ${error instanceof Error ? error.message : "unknown"}`);
    if (error instanceof DailyLimitError) {
      return fail(503, {
        error: "unavailable",
        message: "We've reached our writing limit for today. Try again tomorrow. This didn't use a post.",
      });
    }
    return fail(503, {
      error: "unavailable",
      message: isBusy(error)
        ? "We're busy right now. Try again in a minute. This didn't use a post."
        : "The rewrite didn't come out right. Try once more.",
    });
  }
}
