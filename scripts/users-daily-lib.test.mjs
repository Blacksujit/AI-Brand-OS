import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import {
  authUserCounts,
  gumroadSalesCounts,
  modelBudgetKey,
  quotaCounts,
  rumVisits,
  formatReport,
  runSources,
  waitlistCounts,
} from "./users-daily-lib.mjs";

const NOW = new Date("2026-12-21T12:00:00Z");

/** A fake fetch: routes by URL substring, records calls. */
function fakeFetch(routes) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    for (const [part, reply] of routes) {
      if (String(url).includes(part)) {
        const r = typeof reply === "function" ? reply(String(url), init) : reply;
        return new Response(JSON.stringify(r.body ?? null), { status: r.status ?? 200 });
      }
    }
    return new Response("{}", { status: 404 });
  };
  fn.calls = calls;
  return fn;
}

test("authUserCounts pages through admin users and counts new ones, never returning emails", async () => {
  const users = (n, at) => Array.from({ length: n }, (_, i) => ({ id: `u${i}`, email: `p${i}@x.test`, created_at: at }));
  const pages = [
    [...users(999, "2026-12-01T00:00:00Z"), ...users(1, "2026-12-21T06:00:00Z")],
    [...users(2, "2026-12-16T00:00:00Z"), ...users(1, "garbage")],
  ];
  const fetch = fakeFetch([["/auth/v1/admin/users", (url) => ({ body: { users: pages[Number(new URL(url).searchParams.get("page")) - 1] ?? [] } })]]);
  const result = await authUserCounts({ url: "https://ref.supabase.test", key: "service" }, { fetch, now: NOW });
  assert.deepEqual(result, { total: 1003, new24h: 1, new7d: 3 });
  assert.equal(fetch.calls.length, 2);
  assert.equal(fetch.calls[0].init.headers.authorization, "Bearer service");
  assert.doesNotMatch(JSON.stringify(result), /@/);
});

test("authUserCounts says what failed without echoing the key", async () => {
  const fetch = fakeFetch([["/auth/v1/admin/users", { status: 401, body: { msg: "bad" } }]]);
  await assert.rejects(authUserCounts({ url: "https://ref.supabase.test", key: "s3cret" }, { fetch, now: NOW }), (e) => {
    assert.match(e.message, /401/);
    assert.doesNotMatch(e.message, /s3cret/);
    return true;
  });
});

test("a network failure names the source and the low-level cause, not a bare 'fetch failed'", async () => {
  const fetch = async () => {
    throw new TypeError("fetch failed", { cause: Object.assign(new Error("connect ETIMEDOUT 1.2.3.4:443"), { code: "ETIMEDOUT" }) });
  };
  await assert.rejects(authUserCounts({ url: "https://ref.supabase.test", key: "s3cret" }, { fetch, now: NOW }), (e) => {
    assert.match(e.message, /Supabase auth unreachable/);
    assert.match(e.message, /ETIMEDOUT/);
    assert.doesNotMatch(e.message, /s3cret/);
    return true;
  });
});

test("waitlistCounts reads only created_at and counts the last day", async () => {
  const fetch = fakeFetch([["/rest/v1/waitlist_signups", { body: [{ created_at: "2026-12-10T00:00:00Z" }, { created_at: "2026-12-21T01:00:00Z" }] }]]);
  assert.deepEqual(await waitlistCounts({ url: "https://ref.supabase.test", key: "k" }, { fetch, now: NOW }), { total: 2, new24h: 1 });
  assert.match(fetch.calls[0].url, /select=created_at&/);
});

test("modelBudgetKey matches the app's QuotaKeys.daily('all') naming", () => {
  const expected = `ps:model:${createHmac("sha256", "sec").update("ip:all:2026-12-21").digest("hex")}`;
  assert.equal(modelBudgetKey("ps", "sec", NOW), expected);
});

test("quotaCounts reads today's and yesterday's model calls and counts kept free-rewrite keys", async () => {
  const today = modelBudgetKey("ps", "sec", NOW);
  const yesterday = modelBudgetKey("ps", "sec", new Date("2026-12-20T12:00:00Z"));
  const fetch = fakeFetch([
    [
      "upstash.test",
      (_url, init) => {
        const cmd = JSON.parse(init.body);
        if (cmd[0] === "GET") return { body: { result: cmd[1] === today ? "41" : cmd[1] === yesterday ? "7" : null } };
        if (cmd[0] === "SCAN") return { body: { result: cmd[1] === "0" ? ["9", ["ps:fix:a", "ps:fix:b"]] : ["0", ["ps:fix:c"]] } };
        if (cmd[0] === "TTL") return { body: { result: cmd[1] === "ps:fix:b" ? 3600 : -1 } };
        return { status: 400, body: { error: "unexpected" } };
      },
    ],
  ]);
  const result = await quotaCounts({ url: "https://x.upstash.test", token: "t", namespace: "ps", secret: "sec" }, { fetch, now: NOW });
  assert.deepEqual(result, { modelCallsToday: 41, modelCallsYesterday: 7, freeRewriteUsers: 2 });
  const scans = fetch.calls.map((c) => JSON.parse(c.init.body)).filter((c) => c[0] === "SCAN");
  assert.deepEqual(scans[0].slice(2, 4), ["MATCH", "ps:fix:*"]);
});

test("rumVisits sends a 7-day GraphQL query for the site and sums visits per day", async () => {
  const fetch = fakeFetch([
    [
      "graphql",
      {
        body: {
          data: {
            viewer: {
              accounts: [
                {
                  rumPageloadEventsAdaptiveGroups: [
                    { count: 10, sum: { visits: 4 }, dimensions: { date: "2026-12-20" } },
                    { count: 3, sum: { visits: 2 }, dimensions: { date: "2026-12-21" } },
                  ],
                },
              ],
            },
          },
        },
      },
    ],
  ]);
  const result = await rumVisits({ token: "cf", accountId: "acc", siteTag: "site", host: "plainspoke.sujit.top" }, { fetch, now: NOW });
  assert.deepEqual(result, { days: [{ date: "2026-12-20", visits: 4, pageViews: 10 }, { date: "2026-12-21", visits: 2, pageViews: 3 }], visits7d: 6 });
  const { query, variables } = JSON.parse(fetch.calls[0].init.body);
  assert.deepEqual(variables, { accountTag: "acc", siteTag: "site", host: "plainspoke.sujit.top", since: "2026-12-15", until: "2026-12-21" });
  // The zone's site also counts other sujit.top hosts: the filter must be in the query, not just a variable.
  assert.match(query, /requestHost: \$host/);
});

test("rumVisits reports GraphQL errors instead of showing zero", async () => {
  const fetch = fakeFetch([["graphql", { body: { data: null, errors: [{ message: "not authorized" }] } }]]);
  await assert.rejects(rumVisits({ token: "cf", accountId: "a", siteTag: "s" }, { fetch, now: NOW }), /not authorized/);
});

test("gumroadSalesCounts counts sales and refunds for the last 7 days, never buyer details", async () => {
  const fetch = fakeFetch([
    ["/v2/sales", { body: { success: true, sales: [{ email: "b@x.test", refunded: false, created_at: "2026-12-21T01:00:00Z" }, { email: "c@x.test", refunded: true, created_at: "2026-12-18T01:00:00Z" }] } }],
  ]);
  const result = await gumroadSalesCounts({ token: "g" }, { fetch, now: NOW });
  assert.deepEqual(result, { sales7d: 2, refunded7d: 1, sales24h: 1 });
  assert.match(fetch.calls[0].url, /after=2026-12-14/);
});

test("runSources keeps going when one source fails or is not configured", async () => {
  const sections = await runSources([
    { name: "A", configured: true, run: async () => ({ total: 1 }) },
    { name: "B", configured: false, missing: ["B_TOKEN"], run: async () => assert.fail("must not run") },
    { name: "C", configured: true, run: async () => { throw new Error("boom 500"); } },
  ]);
  assert.deepEqual(sections.map((s) => s.status), ["ok", "skipped", "error"]);
  const text = formatReport(sections, NOW);
  assert.match(text, /A\s+total: 1/);
  assert.match(text, /B\s+not configured \(set B_TOKEN\)/);
  assert.match(text, /C\s+failed: boom 500/);
});
