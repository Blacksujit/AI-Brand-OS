import { test } from "node:test";
import assert from "node:assert/strict";
import { CardSigner, isFixCard } from "@/lib/roast/card";
import { cutPhrases, fixShare } from "@/lib/roast/fixCard";
import { fixShareText } from "@/lib/roast/share";
import { slopReport } from "@/lib/roast/score";

const SECRET = "test-secret-at-least-16-chars";
const DRAFT =
  "I'm thrilled to announce that in today's fast-paced world, it's not about working harder. Let that sink in.";
const REWRITE = "A furniture store hired me to fix their checkout. On a phone it took 9 seconds to load. Now it takes 2.";

test("fix card round-trips and old score cards still verify", () => {
  const signer = new CardSigner(SECRET);
  const fix = signer.verify(signer.sign({ k: "fix", s: 71.6, a: 12.2, x: ["thrilled to announce"] }));
  assert.deepEqual(fix, { k: "fix", s: 72, a: 12, x: ["thrilled to announce"] });
  assert.ok(fix && isFixCard(fix));
  const score = signer.verify(signer.sign({ s: 40, h: "Reads like a template." }));
  assert.deepEqual(score, { s: 40, h: "Reads like a template." });
  assert.ok(score && !isFixCard(score));
});

test("fix card rejects a signed payload with bad fields", () => {
  const signer = new CardSigner(SECRET);
  const forge = (payload: unknown): string => {
    const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
    // Sign the raw payload the same way the signer does, to test parsing rather than the HMAC.
    const mac = (signer as unknown as { mac(d: string): string }).mac(data);
    return `${data}.${mac}`;
  };
  assert.equal(signer.verify(forge({ k: "fix", s: 70, a: 10, x: [] })), null);
  assert.equal(signer.verify(forge({ k: "fix", s: 70, a: 10, x: ["a", "b", "c", "d"] })), null);
  assert.equal(signer.verify(forge({ k: "fix", s: 70, a: 10, x: ["x".repeat(41)] })), null);
  assert.equal(signer.verify(forge({ k: "fix", s: 70, a: 140, x: ["ok"] })), null);
  assert.equal(signer.verify(forge({ k: "other", s: 70, h: "hi" })), null);
});

test("sign drops phrases that are too long and keeps at most three", () => {
  const signer = new CardSigner(SECRET);
  const card = signer.verify(signer.sign({ k: "fix", s: 60, a: 5, x: ["a", "x".repeat(41), "b", "c", "d"] }));
  assert.deepEqual(card, { k: "fix", s: 60, a: 5, x: ["a", "b", "c"] });
});

test("cutPhrases lists only phrases from our lists that the rewrite dropped", () => {
  const cut = cutPhrases(slopReport(DRAFT), slopReport(REWRITE));
  assert.ok(cut.length > 0 && cut.length <= 3);
  for (const phrase of cut) assert.ok(DRAFT.toLowerCase().includes(phrase.toLowerCase()), phrase);
  // A phrase still in the rewrite is not "cut".
  const kept = cutPhrases(slopReport(DRAFT), slopReport(`${REWRITE} Let that sink in.`));
  assert.ok(!kept.some((p) => p.toLowerCase() === "let that sink in"));
});

test("cutPhrases never returns the user's own words", () => {
  const cut = cutPhrases(slopReport("Buy crypto at evil.example #win #now #go #yes"), slopReport("Plain."));
  assert.deepEqual(cut, []);
});

test("fixShare is null without a signer, without a drop, or with nothing cut", () => {
  const signer = new CardSigner(SECRET);
  const before = slopReport(DRAFT);
  const after = slopReport(REWRITE);
  assert.equal(fixShare(null, before, after), null);
  assert.equal(fixShare(signer, after, before), null);
  assert.equal(fixShare(signer, slopReport(REWRITE), slopReport(REWRITE)), null);
  const share = fixShare(signer, before, after);
  assert.ok(share);
  const card = signer.verify(share.token);
  assert.ok(card && isFixCard(card));
  assert.equal(card.s, before.score);
  assert.equal(card.a, after.score);
  assert.deepEqual(card.x, share.cut);
});

test("fixShareText names the drop and the cut phrases", () => {
  assert.equal(
    fixShareText(72, 12, ["thrilled to announce", "let that sink in"]),
    'Took my post from 72/100 generic to 12/100.\n\nCut: "thrilled to announce", "let that sink in".\n\nFix yours:',
  );
});
