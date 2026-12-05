// Spawns the two agent CLIs headless, prompt on stdin, no shell (arguments are passed exactly).
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { builderDenylist } from "./gates.mjs";

/**
 * @typedef {{code: number|null, stdout: string, stderr: string, timedOut: boolean}} RunResult
 */

/**
 * @param {string} command
 * @param {string[]} args
 * @param {{cwd: string, input: string, timeoutMs: number}} opts
 * @returns {Promise<RunResult>}
 */
function run(command, args, { cwd, input, timeoutMs }) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ code: null, stdout, stderr: `${stderr}\n${err.message}`, timedOut });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    });
    child.stdin.end(input);
  });
}

/**
 * Finds Command Code's JS entry so it runs under node without the .cmd shim (cmd.exe would mangle arguments).
 * @param {string|null} configured
 * @returns {string}
 */
export function resolveCommandCodeEntry(configured) {
  if (configured) return configured;
  for (const dir of (process.env.PATH ?? "").split(delimiter)) {
    const entry = join(dir, "node_modules", "command-code", "dist", "index.mjs");
    if (existsSync(entry)) return entry;
  }
  throw new Error("Command Code not found on PATH; set director.entry in scripts/duo/config.json");
}

const USAGE_LIMIT = /usage limit|429|rate limit|quota/i;

/**
 * Asks the director (read-only plan mode). Tries each model in order, moving on only on a usage-limit error.
 * @param {{entry: string, models: string[], prompt: string, cwd: string, timeoutMs: number}} opts
 * @returns {Promise<{ok: true, text: string, model: string} | {ok: false, error: string}>}
 */
export async function runDirector({ entry, models, prompt, cwd, timeoutMs }) {
  const errors = [];
  for (const model of models) {
    const args = [entry, "-p", "-m", model, "--permission-mode", "plan", "--output-format", "json", "--skip-onboarding", "--no-auto-update", "--no-session"];
    const res = await run(process.execPath, args, { cwd, input: prompt, timeoutMs });
    if (res.timedOut) return { ok: false, error: `director ${model} timed out` };
    const final = lastResultLine(res.stdout);
    if (final?.subtype === "success" && typeof final.finalText === "string" && final.finalText.trim()) {
      return { ok: true, text: final.finalText, model };
    }
    const error = String(final?.error ?? res.stderr ?? "no output").slice(0, 300);
    errors.push(`${model}: ${error}`);
    if (!USAGE_LIMIT.test(error)) break;
  }
  return { ok: false, error: errors.join(" | ") };
}

/** @param {string} stdout NDJSON from `commandcode -p --output-format json` @returns {any} */
function lastResultLine(stdout) {
  const lines = stdout.trim().split(/\r?\n/).reverse();
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line);
      if (parsed?.type === "result") return parsed;
    } catch {
      /* progress lines */
    }
  }
  return null;
}

/**
 * Runs one builder task in a fresh Claude Code session: auto mode plus the gate denylist (never bypass mode).
 * @param {{model: string|null, prompt: string, cwd: string, timeoutMs: number}} opts
 * @returns {Promise<{ok: boolean, text: string, sessionId: string|null, denials: unknown, error: string|null}>}
 */
export async function runBuilder({ model, prompt, cwd, timeoutMs }) {
  const args = ["-p", "--permission-mode", "auto", "--output-format", "json"];
  if (model) args.push("--model", model);
  args.push("--disallowedTools", ...builderDenylist());
  const res = await run("claude", args, { cwd, input: prompt, timeoutMs });
  if (res.timedOut) return { ok: false, text: "", sessionId: null, denials: [], error: "builder timed out" };
  try {
    const out = JSON.parse(res.stdout.trim());
    return {
      ok: !out.is_error,
      text: String(out.result ?? ""),
      sessionId: out.session_id ?? null,
      denials: out.permission_denials ?? [],
      error: out.is_error ? String(out.result ?? out.subtype) : null,
    };
  } catch {
    return { ok: false, text: res.stdout, sessionId: null, denials: [], error: `builder output not JSON: ${res.stderr.slice(0, 300)}` };
  }
}
