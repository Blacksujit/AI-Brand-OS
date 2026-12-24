// Copies the app's server secrets from Netlify to Fly.io (spec 050). Prints names only, never values.
// Netlify never gives back values marked secret. On staging those come from frontend/.env.local, or are made new.
// Usage: node scripts/netlify-to-fly.mjs [--stage staging|production] [--apply]
// Without --apply it only shows what would be copied. Uses this machine's Netlify and Fly logins.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs, parseEnv } from "node:util";
import { fillHidden, plan, stageProblem } from "./netlify-to-fly-lib.mjs";

const TIMEOUT_MS = 20_000;
const root = join(import.meta.dirname, "..");
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

function netlifyToken() {
  if (process.env.NETLIFY_AUTH_TOKEN) return process.env.NETLIFY_AUTH_TOKEN;
  const files = [
    process.env.APPDATA && join(process.env.APPDATA, "netlify", "Config", "config.json"),
    join(homedir(), ".config", "netlify", "config.json"),
    join(homedir(), "Library", "Preferences", "netlify", "config.json"),
  ];
  const file = files.find((path) => path && existsSync(path));
  const config = file ? JSON.parse(readFileSync(file, "utf8")) : {};
  return config.users?.[config.userId]?.auth?.token ?? stop("Not logged in to Netlify. Run: npx netlify-cli login");
}

async function netlify(path, token) {
  const response = await fetch(`https://api.netlify.com/api/v1${path}`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch((error) => stop(`Could not reach Netlify (${error.name}). Nothing was changed.`));
  if (response.status === 401) stop("Netlify refused this login. Run: npx netlify-cli login");
  if (!response.ok) stop(`Netlify answered ${response.status} for the settings. Nothing was changed.`);
  return response.json();
}

const { values: options } = parseArgs({ options: { stage: { type: "string", default: "staging" }, apply: { type: "boolean", default: false } } });
const flyToml = readFileSync(join(root, "frontend", "fly.toml"), "utf8");
const problem = stageProblem(options.stage, flyToml);
if (problem) stop(problem);
const app = /^app\s*=\s*"([^"]+)"/m.exec(flyToml)?.[1] ?? stop("frontend/fly.toml names no app.");

const token = netlifyToken();
const { siteId } = JSON.parse(readFileSync(join(root, "frontend", ".netlify", "state.json"), "utf8"));
const site = await netlify(`/sites/${siteId}`, token);
const variables = await netlify(`/accounts/${site.account_id}/env?site_id=${siteId}`, token);

const installed = join(homedir(), ".fly", "bin", process.platform === "win32" ? "flyctl.exe" : "flyctl");
const flyctl = existsSync(installed) ? installed : "flyctl";
const listed = spawnSync(flyctl, ["secrets", "list", "--app", app, "--json"], { encoding: "utf8" });
if (listed.status !== 0) stop("Fly did not list the app's secrets. Run: fly auth login");
const onFly = new Set((JSON.parse(listed.stdout) ?? []).map((secret) => secret.name ?? secret.Name));
const localFile = join(root, "frontend", ".env.local");
const local = existsSync(localFile) ? parseEnv(readFileSync(localFile, "utf8")) : {};
const { copy, hidden, unsafe, missing, kept, check } = fillHidden(plan(variables, options.stage), {
  stage: options.stage, local, onFly, random: () => randomBytes(32).toString("hex"),
});

console.log(`Netlify "${site.name}" (${options.stage} values) -> Fly app "${app}"`);
for (const { name, from } of copy) console.log(`  copy     ${name}  (from ${from})`);
for (const name of kept) console.log(`  already  ${name}  (on Fly, left as it is)`);
for (const name of check) console.log(`  CHECK    ${name}  (on Fly, but it may be the test copy's random value: paste the live one)`);
for (const name of hidden) console.log(`  BY HAND  ${name}  (marked secret in Netlify, which never shows it again)`);
for (const name of unsafe) console.log(`  BY HAND  ${name}  (has line breaks or mixed quotes)`);
for (const name of missing) console.log(`  MISSING  ${name}  (not set in Netlify for ${options.stage})`);

if (!options.apply) {
  console.log("\nNothing was changed. Add --apply to copy.");
} else if (copy.length === 0) {
  stop("\nNothing to copy.");
} else {
  // Values go through standard input, so they never appear in the process list or a file.
  const result = spawnSync(flyctl, ["secrets", "import", "--app", app], {
    input: copy.map(({ line }) => line).join("\n") + "\n",
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (result.status !== 0) stop(`\nFly did not finish${result.error ? ` (${result.error.code})` : ""}. Check: fly secrets list -a ${app}`);
  console.log(`\nCopied ${copy.length} secrets.`);
}
if (hidden.length + unsafe.length > 0) console.log(`Add the BY HAND ones at https://fly.io/apps/${app}/secrets`);
