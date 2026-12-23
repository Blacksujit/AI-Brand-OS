import assert from "node:assert/strict";
import { test } from "node:test";
import { checkDraft, problemWhileTyping } from "@/features/home/draftCheck";
import { HOME_COPY } from "@/features/home/copy";
import { sampleText } from "@/features/sample/sampleDraft";
import { GATE_COPY } from "@/lib/gate/copy";
import { POST_TOO_LONG, POST_TOO_SHORT, ROAST_LIMITS, roastRequestSchema } from "@/lib/roast/schema";

test("draft check: nothing typed asks for a draft", () => {
  for (const text of ["", "  \n "]) assert.deepEqual(checkDraft(text), { kind: "empty", message: HOME_COPY.firstRun.needDraft });
});

test("draft check: a link says why it can't be read, even though it is also short", () => {
  assert.deepEqual(checkDraft("https://lnkd.in/abc"), { kind: "refused", message: GATE_COPY["bare-link"] });
});

test("draft check: short text gets the server's own words, so nobody is sent to /try only to be refused", () => {
  const short = "We closed the books in 4 days.";
  assert.deepEqual(checkDraft(short), { kind: "short", message: POST_TOO_SHORT });
  const server = roastRequestSchema.safeParse({ post: short });
  assert.equal(server.success === false && server.error.issues[0]?.message, POST_TOO_SHORT);
});

test("draft check: a full draft plus facts can pass the limit, and says so here", () => {
  const long = "We closed the books in 4 days. ".repeat(110);
  assert.deepEqual(checkDraft(long), { kind: "long", message: POST_TOO_LONG });
});

test("draft check: the limit counts trimmed text, as the server does", () => {
  const exact = "We closed the books in 4 days, not 9 now.".slice(0, ROAST_LIMITS.postMin);
  assert.equal(exact.length, ROAST_LIMITS.postMin);
  assert.equal(checkDraft(exact).kind, "ok");
  assert.equal(checkDraft(`${exact.slice(0, -1)}     `).kind, "short");
});

test("draft check: the sample can be marked as it is", () => {
  assert.equal(checkDraft(sampleText()).kind, "ok");
});

test("draft check: a post in another language still goes through", () => {
  assert.equal(checkDraft("Hemos cerrado la contabilidad en cuatro días este mes. Antes necesitábamos nueve días para hacerlo.").kind, "ok");
});

test("draft problem while typing: the same one stays, a different one or a good draft clears it", () => {
  const empty = { kind: "empty", message: HOME_COPY.firstRun.needDraft } as const;
  const short = { kind: "short", message: POST_TOO_SHORT } as const;
  assert.deepEqual(problemWhileTyping(short, "We closed the books"), short);
  assert.equal(problemWhileTyping(empty, "We closed the books"), null);
  assert.equal(problemWhileTyping(short, sampleText()), null);
  assert.equal(problemWhileTyping(null, "We closed the books"), null);
});
