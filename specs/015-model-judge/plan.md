# Plan: 015 Model Judge

Spec: `spec.md` (approved 2026-12-09). Order: eval set -> judge behind a flag -> honest fallback -> UI wiring.

## Findings that shape the plan (checked 2026-12-09)
- Gemini key and model work (direct call OK). The roast route still fell back on 1 of 2 identical calls
  (`fallback` then `ai`). The failure is intermittent and silent: no retry on a bad reply, the reason only
  goes to the server log, the user sees a canned roast.
- `#1` counts as a hashtag: `genericness.ts:90` uses `/#\w+/g`.
- Quota: `createQuotaGuard("roast", ...)`; `turn.release()` is only called when `Roaster.roast` throws,
  which is correct, but the fallback path for "no turn / no llm" is silent too.

## Components (each one job, independently testable)
| Unit | File | Job |
|---|---|---|
| Judge prompt | `lib/prompts/judge.ts` | system + user prompt text only |
| Judge | `lib/judge/judge.ts` | `Judge(llm).read(post): JudgeResult`; throws `JudgeError` |
| Span check | `lib/judge/spans.ts` | pure: drop spans not verbatim in post, locate offsets |
| Merge | `lib/judge/merge.ts` | pure: judge spans + rule hits -> markup segments, tagged by origin |
| Eval runner | `eval/run.ts` | scores a labelled set with rules and judge, prints report |
| Eval data | `eval/posts.json` | labelled posts (label + struck spans) |

`Judge` takes an `LlmClient` (DI); route builds it with the existing Gemini -> Groq backup client.

## API (spec first)
`POST /api/roast` response gains `source: "ai" | "rules-only"` and `spans: {text, reason, origin: "model"|"rule"}[]`.
`"fallback"` is removed from scoring responses. Old clients keep working: `score`, `band`, `signals` unchanged.
`rules-only` also carries `retryable: true` when the cause was busy/timeout.

## Decisions
- **ADR-1 Judge returns spans, not prose.** Spans are checkable (verbatim); a roast paragraph is not.
  Rejected: model-only free-text score (unverifiable).
- **ADR-2 Rules stay.** Cheap, instant, used for the live score while typing and as the safety net.
  Rejected: deleting the lexicon (loses the offline path and the existing 357 tests' coverage).
- **ADR-3 No silent template roast.** Rejected: keep `fallbackRoast` (looks like a reading, is not).
- **ADR-4 Same Gemini -> Groq backup as questions** (`createQuestionsLlmFromEnv` pattern), no new vendor.
- **ADR-5 Ship gated by eval**, not by feel (spec success criteria).

## Data / DB
None. Eval data is a repo JSON file. No user text is stored.

## Security / failure
Post text is untrusted: the prompt puts it in a delimited block and the output is JSON-parsed then
span-checked, so injected instructions cannot add spans that are not in the post. Logs carry route, model,
error class; never post text. Timeouts follow the existing `*_TIME` budget pattern; retry once on busy
via `retryWhenBusy`; invalid JSON counts as failure.

## Risks
Latency (+1 model call per score; live typing score stays rules). Small eval set. Quota store across
instances unverified (separate task T012).
