// Daily real-user check (counts only). Usage (from frontend/): npm run users:daily
// Each source runs only when its settings are present (frontend/.env.local or the environment).
// Point it at production values: the counts are only meaningful for the live site.
import { authUserCounts, formatReport, gumroadSalesCounts, quotaCounts, runSources, rumVisits, waitlistCounts } from "./users-daily-lib.mjs";

const env = (name) => process.env[name]?.trim() || "";
const missing = (...names) => names.filter((name) => !env(name));
const deps = { fetch: globalThis.fetch, now: new Date() };

const supabase = { url: env("SUPABASE_URL").replace(/\/+$/, ""), key: env("SUPABASE_SERVICE_ROLE_KEY") };
const SUPABASE = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];
const UPSTASH = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "QUOTA_NAMESPACE", "QUOTA_HASH_SECRET"];
const CLOUDFLARE = ["CLOUDFLARE_API_TOKEN", "CF_ACCOUNT_ID", "CF_RUM_SITE_TAG"];

const source = (name, names, run, note) => ({ name, configured: missing(...names).length === 0, missing: missing(...names), run, note });

const sections = await runSources([
  source("Signups", SUPABASE, () => authUserCounts(supabase, deps)),
  source("Waitlist", SUPABASE, () => waitlistCounts(supabase, deps)),
  source("Usage", UPSTASH, () =>
    quotaCounts(
      { url: env("UPSTASH_REDIS_REST_URL"), token: env("UPSTASH_REDIS_REST_TOKEN"), namespace: env("QUOTA_NAMESPACE"), secret: env("QUOTA_HASH_SECRET") },
      deps,
    ),
  ),
  source("Visits", CLOUDFLARE, () => rumVisits({ token: env("CLOUDFLARE_API_TOKEN"), accountId: env("CF_ACCOUNT_ID"), siteTag: env("CF_RUM_SITE_TAG"), host: env("CF_RUM_HOST") || "plainspoke.sujit.top" }, deps)),
  source("Sales", ["GUMROAD_ACCESS_TOKEN"], () => gumroadSalesCounts({ token: env("GUMROAD_ACCESS_TOKEN") }, deps), "or ask Claude to read Gumroad via its connector"),
]);

console.log(formatReport(sections, deps.now));
if (sections.some((s) => s.status === "error")) process.exitCode = 1;
