/** Monday (UTC) of the week a timestamp falls in, as YYYY-MM-DD. */
export function weekStart(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

/** Rows of { source, created_at } -> [{ week, source, count }], newest week first, biggest source first. */
export function countByWeek(rows) {
  const tally = new Map();
  for (const row of rows) {
    const week = weekStart(row.created_at);
    if (!week) continue;
    const source = row.source || "web";
    const key = `${week}\u0000${source}`;
    tally.set(key, (tally.get(key) ?? 0) + 1);
  }
  return [...tally]
    .map(([key, count]) => ({ week: key.split("\u0000")[0], source: key.split("\u0000")[1], count }))
    .sort((a, b) => b.week.localeCompare(a.week) || b.count - a.count || a.source.localeCompare(b.source));
}

export function formatCounts(counts) {
  if (counts.length === 0) return "No signups yet.";
  const lines = ["week (Mon, UTC)  source               signups"];
  for (const { week, source, count } of counts) lines.push(`${week}       ${source.padEnd(20)} ${count}`);
  const total = counts.reduce((sum, c) => sum + c.count, 0);
  lines.push("", `Total: ${total}`);
  return lines.join("\n");
}
