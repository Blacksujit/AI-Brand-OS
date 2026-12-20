// Daily real-user check: counts only. Never returns or prints emails, user ids, buyer details or keys.
import { createHmac } from "node:crypto";

const DAY_MS = 86_400_000;
const TIMEOUT_MS = 15_000;
const SUPABASE_PAGE = 1000;

const isoDay = (date) => date.toISOString().slice(0, 10);
const since = (now, days) => now.getTime() - days * DAY_MS;
const createdWithin = (iso, now, days) => {
  const t = Date.parse(iso);
  return Number.isFinite(t) && t > since(now, days) && t <= now.getTime();
};

async function getJson(fetch, url, init, what) {
  let response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    // undici only says "fetch failed"; the cause holds the reason (ETIMEDOUT, ENOTFOUND, a TLS error).
    const cause = error?.cause;
    const reason = cause?.code ?? cause?.message ?? error?.name ?? "network error";
    throw new Error(`${what} unreachable: ${reason}`);
  }
  if (!response.ok) throw new Error(`${what} answered ${response.status}`);
  return response.json();
}

/** Supabase auth users (service key): total and how many signed up in the last day / week. */
export async function authUserCounts({ url, key }, { fetch, now }) {
  const headers = { apikey: key, authorization: `Bearer ${key}` };
  let total = 0;
  let new24h = 0;
  let new7d = 0;
  for (let page = 1; ; page += 1) {
    const body = await getJson(fetch, `${url}/auth/v1/admin/users?page=${page}&per_page=${SUPABASE_PAGE}`, { headers }, "Supabase auth");
    const users = Array.isArray(body?.users) ? body.users : [];
    for (const user of users) {
      total += 1;
      if (createdWithin(user.created_at, now, 1)) new24h += 1;
      if (createdWithin(user.created_at, now, 7)) new7d += 1;
    }
    if (users.length < SUPABASE_PAGE) return { total, new24h, new7d };
  }
}

/** Waitlist rows: reads created_at only. */
export async function waitlistCounts({ url, key }, { fetch, now }) {
  let total = 0;
  let new24h = 0;
  for (let from = 0; ; from += SUPABASE_PAGE) {
    const rows = await getJson(
      fetch,
      `${url}/rest/v1/waitlist_signups?select=created_at&order=created_at.asc`,
      { headers: { apikey: key, authorization: `Bearer ${key}`, range: `${from}-${from + SUPABASE_PAGE - 1}`, "range-unit": "items" } },
      "Supabase waitlist",
    );
    const list = Array.isArray(rows) ? rows : [];
    total += list.length;
    new24h += list.filter((row) => createdWithin(row.created_at, now, 1)).length;
    if (list.length < SUPABASE_PAGE) return { total, new24h };
  }
}

/** The key the app's ModelBudget uses for one UTC day (QuotaKeys.daily("all") in scope "model"). */
export function modelBudgetKey(namespace, secret, day) {
  return `${namespace}:model:${createHmac("sha256", secret).update(`ip:all:${isoDay(day)}`).digest("hex")}`;
}

/**
 * Upstash quota store: model calls today and yesterday (all visitors), and how many signed-in people
 * have used a free rewrite (lifetime "fix" keys never expire; daily and code keys do).
 */
export async function quotaCounts({ url, token, namespace, secret }, { fetch, now }) {
  const run = async (command) => {
    const body = await getJson(
      fetch,
      url,
      { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(command) },
      "Upstash",
    );
    if (body?.error) throw new Error(`Upstash refused ${command[0]}: ${body.error}`);
    return body?.result;
  };
  const count = (value) => Number(value ?? 0) || 0;
  const modelCallsToday = count(await run(["GET", modelBudgetKey(namespace, secret, now)]));
  const modelCallsYesterday = count(await run(["GET", modelBudgetKey(namespace, secret, new Date(since(now, 1)))]));

  let freeRewriteUsers = 0;
  let cursor = "0";
  do {
    const [next, keys] = await run(["SCAN", cursor, "MATCH", `${namespace}:fix:*`, "COUNT", "500"]);
    for (const key of keys ?? []) if ((await run(["TTL", key])) === -1) freeRewriteUsers += 1;
    cursor = String(next);
  } while (cursor !== "0");
  return { modelCallsToday, modelCallsYesterday, freeRewriteUsers };
}

// The Web Analytics site belongs to the whole sujit.top zone (other sites live there too): filter by host.
const RUM_QUERY = `query($accountTag: string!, $siteTag: string!, $host: string!, $since: Date!, $until: Date!) {
  viewer { accounts(filter: { accountTag: $accountTag }) {
    rumPageloadEventsAdaptiveGroups(limit: 100, filter: { siteTag: $siteTag, requestHost: $host, date_geq: $since, date_leq: $until }, orderBy: [date_ASC]) {
      count sum { visits } dimensions { date }
    }
  } }
}`;

/** Cloudflare Web Analytics (RUM): visits and page views on one host per UTC day, last 7 days including today. */
export async function rumVisits({ token, accountId, siteTag, host }, { fetch, now }) {
  const body = await getJson(
    fetch,
    "https://api.cloudflare.com/client/v4/graphql",
    {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ query: RUM_QUERY, variables: { accountTag: accountId, siteTag, host, since: isoDay(new Date(since(now, 6))), until: isoDay(now) } }),
    },
    "Cloudflare GraphQL",
  );
  if (body?.errors?.length) throw new Error(`Cloudflare GraphQL: ${body.errors.map((e) => e.message).join("; ")}`);
  const groups = body?.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups ?? [];
  const days = groups.map((g) => ({ date: g.dimensions.date, visits: g.sum?.visits ?? 0, pageViews: g.count ?? 0 }));
  return { days, visits7d: days.reduce((sum, d) => sum + d.visits, 0) };
}

/** Gumroad sales in the last 7 days (all products of the account): counts only. */
export async function gumroadSalesCounts({ token }, { fetch, now }) {
  let sales7d = 0;
  let refunded7d = 0;
  let sales24h = 0;
  let pageKey = null;
  do {
    const query = new URLSearchParams({ after: isoDay(new Date(since(now, 7))) });
    if (pageKey) query.set("page_key", pageKey);
    const body = await getJson(fetch, `https://api.gumroad.com/v2/sales?${query}`, { headers: { authorization: `Bearer ${token}` } }, "Gumroad");
    if (body?.success === false) throw new Error(`Gumroad: ${body.message ?? "request refused"}`);
    for (const sale of body?.sales ?? []) {
      sales7d += 1;
      if (sale.refunded) refunded7d += 1;
      if (createdWithin(sale.created_at, now, 1)) sales24h += 1;
    }
    pageKey = body?.next_page_key ?? null;
  } while (pageKey);
  return { sales7d, refunded7d, sales24h };
}

/** Runs every configured source; one failure never hides the others. */
export async function runSources(sources) {
  return Promise.all(
    sources.map(async (source) => {
      if (!source.configured) return { name: source.name, status: "skipped", missing: source.missing ?? [], note: source.note };
      try {
        return { name: source.name, status: "ok", data: await source.run() };
      } catch (error) {
        return { name: source.name, status: "error", message: error instanceof Error ? error.message : "unknown error" };
      }
    }),
  );
}

function describe(data) {
  return Object.entries(data)
    .map(([key, value]) =>
      Array.isArray(value) ? `${key}: ${value.map((d) => `${d.date} ${d.visits}v/${d.pageViews}pv`).join(", ") || "none"}` : `${key}: ${value}`,
    )
    .join("  ");
}

export function formatReport(sections, now) {
  const lines = [`Plainspoke daily users, ${now.toISOString().slice(0, 16).replace("T", " ")} UTC`];
  for (const s of sections) {
    const label = s.name.padEnd(12);
    if (s.status === "ok") lines.push(`${label}${describe(s.data)}`);
    else if (s.status === "skipped") lines.push(`${label}not configured${s.missing.length ? ` (set ${s.missing.join(", ")})` : ""}${s.note ? `; ${s.note}` : ""}`);
    else lines.push(`${label}failed: ${s.message}`);
  }
  return lines.join("\n");
}
