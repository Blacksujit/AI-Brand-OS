// Run: npm run eval        (needs GEMINI_API_KEY in .env.local). Excluded from tsc: node runs it, imports end in .ts.
// Scores the labelled posts with the rules and with the judge, then applies the ship gate from spec 015.
// The only place post text leaves this machine is the call to the model under test.
import { existsSync, readFileSync } from "node:fs";
import { GeminiClient } from "@/lib/llm/gemini";
import { LlmError } from "@/lib/llm/types";
import { Judge } from "@/lib/judge/judge";
import { JUDGE_PROMPT_VERSION, JUDGE_TEMPERATURE } from "@/lib/prompts/judge";
import { markablePhrases } from "@/lib/roast/markup";
import { slopReport } from "@/lib/roast/score";
import { flipShare, report, ruleLabel, verdict, type Label, type Labelled, type Prediction } from "./metrics.ts";

interface EvalPost extends Labelled {
  text: string;
  source: "founder" | "public";
  /** Set to true only after a person has checked the label and struck phrases. */
  reviewed: boolean;
}

const RUNS = 3;
const MIN_POSTS = 30;
const TIMEOUT_MS = 20_000;

// eval/private/posts.json holds exported posts that git ignores; it is read when it exists.
const files = ["./posts.json", "./private/posts.json"].map((name) => new URL(name, import.meta.url));
const all = files.filter((file) => existsSync(file)).flatMap((file) => JSON.parse(readFileSync(file, "utf8")) as EvalPost[]);
const posts = all.filter((p) => p.reviewed);
console.log(`posts: ${posts.length} reviewed of ${all.length} (${all.length - posts.length} waiting for a label)`);
if (posts.length === 0) {
  console.error("No reviewed posts. Read eval/README.md and label some first.");
  process.exit(1);
}

const apiKey = process.env.GEMINI_API_KEY?.trim();
if (!apiKey) {
  console.error("GEMINI_API_KEY is not set in .env.local.");
  process.exit(1);
}
const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const judge = new Judge(new GeminiClient({ apiKey, model, timeoutMs: TIMEOUT_MS }));

const rules: Prediction[] = posts.map((p) => {
  const r = slopReport(p.text);
  return { id: p.id, label: ruleLabel(r.score), spans: markablePhrases(r.signals) };
});

// Pause between calls so the provider's per-minute limit does not turn into failed reads that look like judge noise.
const PAUSE_MS = Number(process.env.EVAL_PAUSE_MS ?? 4_500);
const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

// Only answered reads are predictions. A failed read is counted and printed, never turned into a made-up label.
const runs: Prediction[][] = [];
let failures = 0;
const total = RUNS * posts.length;
for (let run = 0; run < RUNS; run++) {
  const predictions: Prediction[] = [];
  for (const p of posts) {
    try {
      const read = await judge.read(p.text);
      predictions.push({ id: p.id, label: read.label as Label, spans: read.spans.map((s) => s.text) });
    } catch (error: unknown) {
      failures++;
      const status = error instanceof LlmError && error.status ? ` status ${error.status}` : "";
      console.error(`run ${run + 1} ${p.id}: ${error instanceof Error ? `${error.name}${status}: ${error.message}` : "error"}`);
    }
    await pause(PAUSE_MS);
  }
  runs.push(predictions);
}

const answered = new Set(runs[0]!.map((p) => p.id));
const scored = posts.filter((p) => answered.has(p.id));
const first = runs[0]!;
const rulesReport = report(scored, rules.filter((r) => answered.has(r.id)));
const judgeReport = report(scored, first);
const flips = flipShare(runs);
const pct = (n: number): string => `${(n * 100).toFixed(0)}%`;

console.log(`\nmodel ${model} | prompt ${JUDGE_PROMPT_VERSION} | temperature ${JUDGE_TEMPERATURE} | runs ${RUNS} | failed reads ${failures} of ${total} | scored on ${scored.length} of ${posts.length} posts answered in run 1`);
console.log("                agreement  precision  recall");
console.log(`rules           ${pct(rulesReport.agreement).padEnd(10)} ${pct(rulesReport.precision).padEnd(10)} ${pct(rulesReport.recall)}`);
console.log(`judge (run 1)   ${pct(judgeReport.agreement).padEnd(10)} ${pct(judgeReport.precision).padEnd(10)} ${pct(judgeReport.recall)}`);
console.log(`label flips between runs: ${pct(flips)}`);
console.log("\nrules got wrong:\n  " + (rulesReport.wrong.join("\n  ") || "none"));
console.log("judge got wrong:\n  " + (judgeReport.wrong.join("\n  ") || "none"));

const decision = verdict(rulesReport, judgeReport, flips);
if (posts.length < MIN_POSTS) console.log(`\nOnly ${posts.length} posts (spec wants ${MIN_POSTS} to 50): treat this as a signal, not proof.`);
console.log(decision.ship ? "\nGATE: PASS. The judge may ship." : `\nGATE: FAIL. ${decision.reasons.join("; ")}.`);
