import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addRecentPost,
  emptyRecentPosts,
  parseRecentPosts,
  RECENT_LIMITS,
  recentPostFrom,
  type RecentPost,
  type RecentPosts,
} from "@/lib/posts/recent";

const AT = "2026-12-19T09:30:00.000Z";

function entry(id: string, at = AT): RecentPost {
  return { id, at, post: `Post ${id}.`, claims: 2, traced: 1, channels: ["linkedin"] };
}

test("recentPostFrom counts sourced and unsourced sentences as claims, never linking ones", () => {
  const made = recentPostFrom(
    {
      post: "We cut no-shows by 30%. That mattered. Dr. Kale agreed.",
      sentences: [
        { status: "sourced" },
        { status: "linking" },
        { status: "unsourced" },
      ],
      versions: [],
    },
    AT,
    "r-1",
  );
  assert.deepEqual(made, {
    id: "r-1",
    at: AT,
    post: "We cut no-shows by 30%. That mattered. Dr. Kale agreed.",
    claims: 2,
    traced: 1,
    channels: ["linkedin"],
  });
});

test("recentPostFrom lists LinkedIn first, then each channel version written, once each", () => {
  const made = recentPostFrom(
    {
      post: "A post.",
      sentences: [],
      versions: [
        { channel: "x", parts: ["a"], truncated: false },
        { channel: "threads", parts: ["b"], truncated: false },
        { channel: "x", parts: ["c"], truncated: false },
      ],
    },
    AT,
    "r-2",
  );
  assert.deepEqual(made.channels, ["linkedin", "x", "threads"]);
});

test("recentPostFrom cuts an over-long post to the stored maximum", () => {
  const long = "a".repeat(RECENT_LIMITS.postMax + 50);
  const made = recentPostFrom({ post: long, sentences: [], versions: [] }, AT, "r-3");
  assert.equal(made.post.length, RECENT_LIMITS.postMax);
});

test("addRecentPost puts the newest first", () => {
  const one = addRecentPost(emptyRecentPosts(), entry("a"));
  const two = addRecentPost(one, entry("b"));
  assert.deepEqual(
    two.posts.map((post) => post.id),
    ["b", "a"],
  );
});

test("the 21st entry drops the oldest", () => {
  let list: RecentPosts = emptyRecentPosts();
  for (let i = 1; i <= RECENT_LIMITS.entries + 1; i += 1) list = addRecentPost(list, entry(`p-${i}`));
  assert.equal(RECENT_LIMITS.entries, 20);
  assert.equal(list.posts.length, 20);
  assert.equal(list.posts[0]?.id, "p-21");
  assert.equal(list.posts.at(-1)?.id, "p-2");
  assert.ok(!list.posts.some((post) => post.id === "p-1"));
});

test("addRecentPost does not change the list it was given", () => {
  const before = addRecentPost(emptyRecentPosts(), entry("a"));
  addRecentPost(before, entry("b"));
  assert.equal(before.posts.length, 1);
});

test("parseRecentPosts reads back what was saved", () => {
  const list = addRecentPost(addRecentPost(emptyRecentPosts(), entry("a")), entry("b"));
  assert.deepEqual(parseRecentPosts(JSON.parse(JSON.stringify(list))), list);
});

test("a tampered store reads as empty (null), never half-trusted", () => {
  for (const raw of [null, "text", 7, [], {}, { version: 2, posts: [] }, { version: 1, posts: "x" }, { version: 1 }]) {
    assert.equal(parseRecentPosts(raw), null, JSON.stringify(raw));
  }
});

test("parseRecentPosts drops junk entries and keeps the good ones in order", () => {
  const good = entry("good");
  const raw = {
    version: 1,
    posts: [
      good,
      null,
      { ...good, id: "" },
      { ...good, id: "bad-date", at: "not a date" },
      { ...good, id: "empty-post", post: "  " },
      { ...good, id: "too-long", post: "a".repeat(RECENT_LIMITS.postMax + 1) },
      { ...good, id: "neg", claims: -1 },
      { ...good, id: "frac", traced: 0.5 },
      { ...good, id: "more-traced", claims: 1, traced: 2 },
      { ...good, id: "channel", channels: ["linkedin", "myspace"] },
      { ...good, id: "no-channel", channels: [] },
      { ...good, id: "dupe-channel", channels: ["linkedin", "linkedin"] },
      { ...good, id: "<script>".repeat(20) },
      { ...good, id: "second" },
    ],
  };
  assert.deepEqual(
    parseRecentPosts(raw)?.posts.map((post) => post.id),
    ["good", "second"],
  );
});

test("parseRecentPosts drops a repeated id and keeps at most the cap", () => {
  const posts = Array.from({ length: RECENT_LIMITS.entries + 5 }, (_, i) => entry(`p-${i}`));
  posts.splice(1, 0, entry("p-0"));
  const parsed = parseRecentPosts({ version: 1, posts });
  assert.equal(parsed?.posts.length, RECENT_LIMITS.entries);
  assert.equal(parsed?.posts.filter((post) => post.id === "p-0").length, 1);
});
