// After a post was written, the page said "2 of 3 free posts left" and the account menu still said 3 (Fly copy, 2026-12-25).
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { writeBrief } from "@/features/brief/api";
import { POST_USED } from "@/features/offer/postUsed";
import { fetchQuestions, rewritePost } from "@/features/redpen/api";

const realFetch = globalThis.fetch;
let heard = 0;

function answer(status: number): void {
  globalThis.fetch = async () => Response.json({ error: "quota", message: "none left" }, { status });
}

beforeEach(() => {
  heard = 0;
  const page = new EventTarget();
  page.addEventListener(POST_USED, () => heard++);
  Object.assign(globalThis, { window: page });
});

afterEach(() => {
  globalThis.fetch = realFetch;
  Reflect.deleteProperty(globalThis, "window");
});

type RewriteRequest = Parameters<typeof rewritePost>[0];
type BriefRequest = Parameters<typeof writeBrief>[0];

test("a written post is announced once, from the rewrite and from the Monday brief", async () => {
  answer(200);
  await rewritePost({} as RewriteRequest);
  assert.equal(heard, 1);
  await writeBrief({} as BriefRequest);
  assert.equal(heard, 2);
});

test("a refused or failed request, or only asking questions, is not announced", async () => {
  answer(402);
  await rewritePost({} as RewriteRequest);
  await writeBrief({} as BriefRequest);
  globalThis.fetch = async () => Promise.reject(new Error("offline"));
  await rewritePost({} as RewriteRequest);
  await writeBrief({} as BriefRequest);
  answer(200);
  await fetchQuestions("a post");
  assert.equal(heard, 0);
});

test("the account menu reads the count again when a post is announced", () => {
  const menu = readFileSync(new URL("../auth/components/AccountMenu.tsx", import.meta.url), "utf8");
  assert.match(menu, /addEventListener\(POST_USED, read\)/);
  assert.match(menu, /removeEventListener\(POST_USED, read\)/);
});
