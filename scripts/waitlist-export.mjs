// Prints the waitlist as CSV (oldest first). Founder-only: needs the server-side Supabase settings.
// Usage (from frontend/): npm run waitlist:export > waitlist.csv
// Keep the CSV out of git and delete it when you are done: it holds people's emails.

const PAGE = 1000;
const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (frontend/.env.local), then run `npm run waitlist:export` from frontend/.");
  process.exit(1);
}

/** Quotes a CSV cell, and defuses spreadsheet formulas in text a visitor typed (=, +, -, @). */
function cell(value) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

async function fetchPage(from) {
  const response = await fetch(`${url}/rest/v1/waitlist_signups?select=email,note,source,created_at&order=created_at.asc,id.asc`, {
    headers: { apikey: key, authorization: `Bearer ${key}`, range: `${from}-${from + PAGE - 1}`, "range-unit": "items" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Supabase answered ${response.status}. Check the URL and that the migration is applied.`);
  return response.json();
}

try {
  console.log(["email", "note", "source", "created_at"].join(","));
  for (let from = 0; ; from += PAGE) {
    const rows = await fetchPage(from);
    for (const row of rows) console.log([row.email, row.note, row.source, row.created_at].map(cell).join(","));
    if (rows.length < PAGE) break;
  }
} catch (error) {
  console.error(`Export failed: ${error instanceof Error ? error.message : "unknown error"}`);
  process.exit(1);
}
