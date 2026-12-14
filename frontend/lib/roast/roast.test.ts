// Run: node --test lib/roast/roast.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreBand, clampScore } from "./band.ts";
import { CardSigner } from "./card.ts";
import { fallbackRoast, parseRoast, RoastParseError } from "./core.ts";
import { Roaster } from "./roaster.ts";
import { roastRequestSchema } from "./schema.ts";
import { slopReport } from "./score.ts";
import { fixRewriteRequestSchema } from "../fix/schema.ts";
import { parseRewrite } from "../fix/core.ts";
import { isBusy } from "../llm/busy.ts";
import { LlmError } from "../llm/types.ts";

const SECRET = "test-secret-at-least-16-chars";

test("scoreBand maps boundaries and clamps", () => {
  assert.equal(scoreBand(0).key, "human");
  assert.equal(scoreBand(0).title, "All you");
  assert.equal(scoreBand(19).key, "human");
  assert.equal(scoreBand(20).key, "mixed");
  assert.equal(scoreBand(45).key, "generic");
  assert.equal(scoreBand(70).key, "slop");
  assert.equal(scoreBand(250).key, "slop");
  assert.equal(scoreBand(-5).key, "human");
  assert.equal(clampScore(Number.NaN), 0);
});

test("card token round-trips", () => {
  const signer = new CardSigner(SECRET);
  const token = signer.sign({ s: 72.4, h: "This post was assembled, not written." });
  assert.deepEqual(signer.verify(token), { s: 72, h: "This post was assembled, not written." });
});

test("card rejects tampering, wrong secret and junk", () => {
  const signer = new CardSigner(SECRET);
  const token = signer.sign({ s: 10, h: "Clean." });
  const [data, sig] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ s: 10, h: "Buy crypto at evil.example" })).toString("base64url");
  assert.equal(signer.verify(`${forged}.${sig}`), null);
  assert.equal(new CardSigner("another-secret-16-chars").verify(token), null);
  assert.equal(signer.verify(`${data}.${sig}.x`), null);
  assert.equal(signer.verify(""), null);
  assert.equal(signer.verify(null), null);
  assert.equal(signer.verify("a".repeat(5000)), null);
});

test("card signer refuses a short secret", () => {
  assert.throws(() => new CardSigner("short"));
});

test("parseRoast tolerates fences, clips lengths and caps lines", () => {
  const raw = '```json\n{"headline":"' + "x".repeat(200) + '","lines":["a","b","c","d"],"translation":"t"}\n```';
  const roast = parseRoast(raw);
  assert.equal(roast.headline.length, 90);
  assert.ok(roast.headline.endsWith("…"));
  assert.deepEqual(roast.lines, ["a", "b", "c"]);
});

test("parseRoast rejects bad output", () => {
  assert.throws(() => parseRoast("no json here"), RoastParseError);
  assert.throws(() => parseRoast('{"headline":"h","lines":[],"translation":"t"}'), RoastParseError);
  assert.throws(() => parseRoast('{"lines":["a"],"translation":"t"}'), RoastParseError);
});

const COPY = {
  lines: { "Stock phrases": "Classics: {hits}.", "Em dashes": "{hits} dashes." },
  cleanLines: ["clean 1", "clean 2", "clean 3"],
  cleanHeadline: "C",
  headlines: { slop: "S", generic: "G", mixed: "M", human: "H" },
  translation: "T",
};

test("fallbackRoast orders signals by weight and fills hits", () => {
  const roast = fallbackRoast(
    {
      score: 40,
      verdict: "mixed",
      signals: [
        { label: "Em dashes", hits: ["2×"], points: 6 },
        { label: "Stock phrases", hits: ["delve", "journey"], points: 16 },
      ],
    },
    "mixed",
    COPY,
  );
  assert.equal(roast.headline, "M");
  assert.deepEqual(roast.lines, ['Classics: "delve", "journey".', '"2×" dashes.']);
});

test("fallbackRoast uses the clean text when nothing was found", () => {
  const roast = fallbackRoast({ score: 0, verdict: "human", signals: [] }, "human", COPY);
  assert.deepEqual(roast.lines, ["clean 1", "clean 2", "clean 3"]);
  assert.equal(roast.headline, "C");
});

// One score for the roast and the rewrite (spec 003 US5: T023, research R8)

const SLOPPY =
  "Thrilled to announce our game-changer! We leveraged synergy to unlock value across the ecosystem. Excited for what comes next.";

test("a padded post scores the same through the roast and rewrite schemas (FR-008)", () => {
  const padded = `  \n${SLOPPY}\n\n  `;
  const roasted = roastRequestSchema.parse({ post: padded }).post;
  const answers = [{ id: "q1", quote: "game-changer", ask: "What changed?", answer: "Setup went from 3 days to 1" }];
  const rewritten = fixRewriteRequestSchema.parse({ post: padded, answers }).post;
  assert.equal(roasted, rewritten);
  assert.equal(slopReport(roasted).score, slopReport(rewritten).score);
  assert.ok(slopReport(roasted).score > 0);
});

test("a 3,000-char rewrite scores the same as roasting the delivered post (SC-006)", () => {
  const long = `${SLOPPY} `.repeat(30);
  const delivered = parseRewrite(JSON.stringify({ post: `  ${long}  ` }));
  assert.ok(delivered.length <= 3000);
  const roasted = roastRequestSchema.parse({ post: delivered }).post;
  assert.equal(slopReport(delivered).score, slopReport(roasted).score);
});

/** A roaster whose model replies in order (the last repeats); an Error reply makes that call throw. */
function roasterSetup(replies: readonly (string | Error)[]): { roast: () => Promise<unknown>; waits: number[]; calls: () => number } {
  const waits: number[] = [];
  let calls = 0;
  const llm = {
    async complete(): Promise<string> {
      const reply = replies[Math.min(calls++, replies.length - 1)];
      if (reply instanceof Error) throw reply;
      return reply ?? "";
    },
  };
  const post = "We are thrilled to announce a game-changer for teams everywhere.";
  const roaster = new Roaster(llm, async (ms) => void waits.push(ms));
  return { roast: () => roaster.roast(post, slopReport(post)), waits, calls: () => calls };
}

const ROAST_JSON = `{"headline":"H","lines":["a","b"],"translation":"t"}`;

test("the roast asks a busy model once more after a wait", async () => {
  for (const [status, wait] of [[429, 5_000], [503, 1_500]] as const) {
    const { roast, waits, calls } = roasterSetup([new LlmError("busy", status), ROAST_JSON]);
    assert.deepEqual(await roast(), parseRoast(ROAST_JSON));
    assert.deepEqual(waits, [wait]);
    assert.equal(calls(), 2);
  }
});

test("the roast gives up after a second busy reply, and doesn't retry other failures", async () => {
  const busy = roasterSetup([new LlmError("busy", 503)]);
  await assert.rejects(busy.roast(), (error: unknown) => isBusy(error));
  assert.equal(busy.calls(), 2);
  for (const reply of [new LlmError("timeout"), new LlmError("server error", 500), "not JSON"]) {
    const { roast, waits, calls } = roasterSetup([reply]);
    await assert.rejects(roast());
    assert.deepEqual(waits, []);
    assert.equal(calls(), 1);
  }
});
