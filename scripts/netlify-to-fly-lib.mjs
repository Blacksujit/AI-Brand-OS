// Pure rules for copying server secrets from Netlify to Fly.io (spec 050). No value is ever put in a message.

export const REQUIRED = [
  "SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "GEMINI_API_KEY", "GROQ_API_KEY",
  "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "QUOTA_HASH_SECRET", "EDGE_SECRET", "ROAST_CARD_SECRET",
];
export const OPTIONAL = [
  "QUOTA_NAMESPACE", "GEMINI_MODEL", "STUDIO_ACCESS_CODES", "INVITE_CODES", "GUMROAD_PRO_PRODUCTS", "JUDGE_ENABLED",
  "MODEL_DAILY_CAP", "ROAST_FREE_DAILY", "FIX_FREE_TOTAL", "SYNC_DAILY_LIMIT", "INVITE_DAILY_TRIES", "WAITLIST_DAILY_TRIES",
];

/** The value Netlify itself would use for this stage: the most specific context wins. */
export function valueFor(variable, stage) {
  const values = variable?.values ?? [];
  const inContext = (context, parameter) =>
    values.find((v) => v.context === context && (parameter === undefined || v.context_parameter === parameter));
  const found =
    stage === "production"
      ? inContext("production") ?? inContext("all")
      : inContext("branch", "staging") ?? inContext("branch-deploy") ?? inContext("all");
  return found ? { value: found.value ?? "", from: found.context } : null;
}

/** One line for `fly secrets import`, or null when the value can't be written safely on one line. */
export function importLine(name, value) {
  if (/[\r\n]/.test(value)) return null;
  const quote = !value.includes("'") ? "'" : !/["\\]/.test(value) ? '"' : null;
  return quote && `${name}=${quote}${value}${quote}`;
}

/** Sorts every name into copy, unreadable (Netlify hides it), unsafe, or missing. */
export function plan(variables, stage) {
  const byName = new Map(variables.map((variable) => [variable.key, variable]));
  const result = { copy: [], hidden: [], unsafe: [], missing: [] };
  for (const name of [...REQUIRED, ...OPTIONAL]) {
    const variable = byName.get(name);
    const found = valueFor(variable, stage);
    if (!found) {
      if (REQUIRED.includes(name)) result.missing.push(name);
      continue;
    }
    // Netlify never gives a value marked secret back: it is empty or masked with asterisks.
    if (!found.value.trim() || /^\*+/.test(found.value) || (variable.is_secret && found.value.includes("****"))) {
      result.hidden.push(name);
      continue;
    }
    const line = importLine(name, found.value);
    if (line) result.copy.push({ name, from: found.from, line });
    else result.unsafe.push(name);
  }
  return result;
}

/** The token in copied text: the value alone, or the NAME="value" line that Upstash's .env tab copies. */
export function tokenIn(name, text) {
  const line = text.split(/\r?\n/).find((l) => l.trim().startsWith(`${name}=`));
  const value = (line ? line.trim().slice(name.length + 1) : text).trim().replace(/^(["'])(.*)\1$/, "$2");
  // One long unbroken run with a digit and a small letter: skips a sentence, a command, a web address or the name itself.
  return /^(?=.*[0-9])(?=.*[a-z])[A-Za-z0-9_\-+/.]{30,}={0,2}$/.test(value) ? value : null;
}

/** Random strings of our own. A new one on a test copy only resets its test limits and old test share links. */
const GENERATED = ["QUOTA_HASH_SECRET", "ROAST_CARD_SECRET"];

/**
 * Other sources for what Netlify hides, on a test copy only: live values must be the real ones.
 * `onFly` holds names Fly already has; those are left alone so a second run changes nothing.
 * `check` holds the ones that may still be a test copy's random value: with a new QUOTA_HASH_SECRET every live count restarts at 0.
 */
export function fillHidden(planned, { stage, local, onFly, random }) {
  const result = { ...planned, copy: [...planned.copy], hidden: [], kept: [], check: [] };
  // Keys for another Supabase project would not work with the address we copy.
  const address = planned.copy.find(({ name }) => name === "SUPABASE_URL")?.line;
  const sameProject = Boolean(local.SUPABASE_URL) && importLine("SUPABASE_URL", local.SUPABASE_URL) === address;
  for (const name of planned.hidden) {
    const usable = local[name] && (name !== "SUPABASE_SERVICE_ROLE_KEY" || sameProject);
    const [value, from] = usable ? [local[name], ".env.local"] : GENERATED.includes(name) ? [random(), "new random value"] : [];
    const line = value && importLine(name, value);
    if (onFly.has(name)) (stage === "production" && GENERATED.includes(name) ? result.check : result.kept).push(name);
    else if (stage === "staging" && line) result.copy.push({ name, from, line });
    else result.hidden.push(name);
  }
  return result;
}

/** The app keeps live and test data apart by the stage it was built with, so the secrets must match that build. */
export function stageProblem(stage, flyToml) {
  if (stage !== "staging" && stage !== "production") return `Unknown stage "${stage}": use staging or production.`;
  const built = /^\s*CONTEXT\s*=\s*"([^"]*)"/m.exec(flyToml)?.[1] === "production" ? "production" : "staging";
  return built === stage ? null : `frontend/fly.toml builds ${built}, so ${stage} secrets don't belong there.`;
}
