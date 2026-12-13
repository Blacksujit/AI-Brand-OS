// Prints waitlist signups per week and per source. Reads only source and created_at, never emails.
// Usage (from frontend/): npm run waitlist:counts
import { countByWeek, formatCounts } from "./waitlist-counts-lib.mjs";

const PAGE = 1000;
const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (frontend/.env.local), then run `npm run waitlist:counts` from frontend/.");
  process.exit(1);
}

async function fetchPage(from) {
  const response = await fetch(`${url}/rest/v1/waitlist_signups?select=source,created_at&order=created_at.asc,id.asc`, {
    headers: { apikey: key, authorization: `Bearer ${key}`, range: `${from}-${from + PAGE - 1}`, "range-unit": "items" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Supabase answered ${response.status}. Check the URL and that the migration is applied.`);
  return response.json();
}

try {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const page = await fetchPage(from);
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  console.log(formatCounts(countByWeek(rows)));
} catch (error) {
  console.error(`Counts failed: ${error instanceof Error ? error.message : "unknown error"}`);
  process.exit(1);
}
