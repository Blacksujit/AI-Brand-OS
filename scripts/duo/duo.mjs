#!/usr/bin/env node
// Duo loop: a director model (Command Code) plans and reviews, Claude Code builds. Spec: docs/agents/01_DUO_LOOP_SPEC.md.
// Usage: node scripts/duo/duo.mjs [--goal "..."] [--resume] [--max-iterations N] [--max-hours H]
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { resolveCommandCodeEntry, runBuilder, runDirector } from "./lib/agents.mjs";
import { gateDenials, remoteHead } from "./lib/gates.mjs";
import { parseBrief, parseDirective, renderTemplate, summarizeHistory } from "./lib/protocol.mjs";
import { DuoStore } from "./lib/state.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const MINUTE = 60_000;

/** @returns {{goal?: string, resume: boolean, maxIterations?: number, maxHours?: number}} */
function readArgs() {
  const { values } = parseArgs({
    options: {
      goal: { type: "string" },
      resume: { type: "boolean", default: false },
      "max-iterations": { type: "string" },
      "max-hours": { type: "string" },
    },
  });
  const num = (v) => (v === undefined ? undefined : Number(v));
  return { goal: values.goal, resume: values.resume, maxIterations: num(values["max-iterations"]), maxHours: num(values["max-hours"]) };
}

/** @param {string} cwd @param {string[]} args @returns {string} */
function git(cwd, args) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  } catch (err) {
    return `(git ${args.join(" ")} failed: ${err.message.split("\n")[0]})`;
  }
}

/** @param {string} root @returns {string} */
function repoSnapshot(root) {
  return [
    `Branch: ${git(root, ["branch", "--show-current"])}`,
    `Commits not on origin: ${git(root, ["rev-list", "--count", "@{u}..HEAD"])}`,
    `Recent commits:\n${git(root, ["log", "--oneline", "-8"])}`,
    `Working tree:\n${git(root, ["status", "--short"]) || "(clean)"}`,
  ].join("\n");
}

/**
 * Preview deploy by the orchestrator itself, never --prod. The builder has no vercel access at all.
 * @param {string} cwd frontend dir
 * @returns {Promise<{url: string|null, output: string}>}
 */
function previewDeploy(cwd) {
  return new Promise((resolve) => {
    // Fixed arguments only, so running through the shell (needed for the vercel .cmd shim) is safe.
    const child = spawn("vercel", ["deploy", "--yes"], { cwd, shell: true, windowsHide: true });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    const timer = setTimeout(() => child.kill(), 15 * MINUTE);
    child.on("close", () => {
      clearTimeout(timer);
      const urls = out.match(/https:\/\/[^\s]+\.vercel\.app/g) ?? [];
      resolve({ url: urls.at(-1) ?? null, output: out.slice(-1500) });
    });
  });
}

/** @param {import("./lib/protocol.mjs").Brief|null} brief @returns {string} */
function briefText(brief) {
  if (!brief) return "(none yet: this is the first step)";
  return JSON.stringify(brief, null, 2);
}

async function main() {
  const args = readArgs();
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  const config = JSON.parse(readFileSync(join(HERE, "config.json"), "utf8"));
  const limits = {
    ...config.limits,
    ...(args.maxIterations ? { maxIterations: args.maxIterations } : {}),
    ...(args.maxHours ? { maxHours: args.maxHours } : {}),
  };
  const directorTemplate = readFileSync(join(HERE, "prompts", "director.md"), "utf8");
  const builderTemplate = readFileSync(join(HERE, "prompts", "builder.md"), "utf8");
  const commandCodeEntry = resolveCommandCodeEntry(config.director.entry);

  const store = new DuoStore(root);
  if (args.goal) store.writeGoal(args.goal);
  const goal = store.readGoal();
  if (!goal) {
    console.error('No goal. Write .duo/GOAL.md or pass --goal "..."');
    process.exit(2);
  }

  /** @type {import("./lib/state.mjs").LoopState} */
  const state =
    (args.resume && store.loadState()) || {
      iteration: 0,
      startedAt: new Date().toISOString(),
      remoteHeadAtStart: remoteHead(root, config.branch),
      history: [],
    };
  // On resume the founder may have pushed in between (that is the point of stopping), so re-read the baseline.
  if (args.resume) state.remoteHeadAtStart = remoteHead(root, config.branch);
  const runStartedAt = Date.now();
  store.log("start", { goal: goal.slice(0, 120), resume: args.resume, remote: state.remoteHeadAtStart ?? "unknown" });

  /** @param {string} reason @param {string} body @param {number} code */
  const stop = (reason, body, code) => {
    store.saveState(state);
    store.writeInbox(reason, body);
    store.log("stop", { reason });
    console.log(`\nStopped: ${reason}. Read .duo/INBOX.md`);
    process.exit(code);
  };
  process.on("SIGINT", () => stop("stopped by the founder (Ctrl+C)", "Resume with: node scripts/duo/duo.mjs --resume", 130));

  let directorFailures = 0;
  let builderFailures = 0;
  let pendingPreview = /** @type {string} */ ("");

  for (;;) {
    if (store.stopRequested()) stop("STOP file found", "Delete .duo/STOP, then resume with --resume.", 0);
    if (state.iteration >= limits.maxIterations) stop("iteration limit", `Reached ${limits.maxIterations} iterations. Review the commits, then --resume with a higher --max-iterations.`, 0);
    if (Date.now() - runStartedAt > limits.maxHours * 60 * MINUTE) stop("time limit", `Ran ${limits.maxHours} hours.`, 0);

    state.iteration += 1;
    const n = state.iteration;
    const last = state.history.at(-1) ?? null;

    const directorPrompt = renderTemplate(directorTemplate, {
      goal,
      repo: repoSnapshot(root),
      history: summarizeHistory(state.history, limits.historyForDirector),
      last_brief: briefText(last?.brief ?? null),
      preview: pendingPreview,
    });
    store.log("director", { iteration: n });
    const dir = await runDirector({
      entry: commandCodeEntry,
      models: config.director.models,
      prompt: directorPrompt,
      cwd: root,
      timeoutMs: config.director.timeoutMinutes * MINUTE,
    });
    store.transcript(n, "director", directorPrompt, dir.ok ? `(model: ${dir.model})\n\n${dir.text}` : `ERROR: ${dir.error}`);
    if (!dir.ok) stop("director unavailable", dir.error, 1);

    const parsed = parseDirective(dir.text);
    if (!parsed.ok) {
      directorFailures += 1;
      store.log("director_unparseable", { error: parsed.error, failures: directorFailures });
      state.iteration -= 1;
      if (directorFailures >= limits.maxDirectorParseFailuresInARow) stop("director replies unparseable", parsed.error, 1);
      continue;
    }
    directorFailures = 0;
    const directive = parsed.value;
    store.log("directive", { model: dir.model, status: directive.status, task: directive.task });
    pendingPreview = "";

    if (directive.status === "done") {
      state.history.push({ directive, brief: null, builderSession: null });
      stop("goal done", `Director's review:\n${directive.review}\n\nRecent steps:\n${summarizeHistory(state.history, 6)}`, 0);
    }
    if (directive.status === "needs_founder") {
      state.history.push({ directive, brief: null, builderSession: null });
      stop("needs the founder", `${directive.founder_question}\n\nDirector's review: ${directive.review}\n\nAfter you act, resume with: node scripts/duo/duo.mjs --resume`, 0);
    }
    if (directive.status === "preview") {
      store.log("preview_deploy", { iteration: n });
      // Hosting moved to Netlify, which builds previews from PRs; the founder opens those. Off by default.
      const preview = config.previewDeploy
        ? await previewDeploy(join(root, config.frontendDir))
        : { url: null, output: "Preview deploys are off (previewDeploy: false). Rely on tsc + npm test; the founder checks the Netlify PR preview." };
      pendingPreview = preview.url
        ? `\n# Preview deployed\n${preview.url} (task a check of it; the builder may use curl and Playwright on it)`
        : `\n# Preview deploy FAILED\n${preview.output}`;
      state.history.push({ directive, brief: null, builderSession: null, previewUrl: preview.url });
      store.log("preview_result", { url: preview.url ?? "failed" });
      store.saveState(state);
      continue;
    }

    const builderPrompt = renderTemplate(builderTemplate, {
      goal,
      task: directive.task,
      acceptance: directive.acceptance.map((a) => `- ${a}`).join("\n") || "- (none given: use judgment)",
      review: directive.review || "(none)",
    });
    store.log("builder", { iteration: n });
    const build = await runBuilder({
      model: config.builder.model,
      prompt: builderPrompt,
      cwd: root,
      timeoutMs: config.builder.timeoutMinutes * MINUTE,
    });
    store.transcript(n, "builder", builderPrompt, build.text || `ERROR: ${build.error}`);
    const brief = build.ok ? parseBrief(build.text) : parseBrief(`{"result":"failed","summary":${JSON.stringify(build.error ?? "builder error")}}`);
    state.history.push({ directive, brief, builderSession: build.sessionId });
    store.log("brief", { result: brief.result, commit: brief.commit ?? "none", summary: brief.summary, session: build.sessionId ?? "none" });
    store.saveState(state);

    const gated = gateDenials(build.denials);
    if (gated.length) stop("builder tried a gated command", `Denied:\n${gated.join("\n")}\n\nBrief: ${brief.summary}`, 1);

    const remoteNow = remoteHead(root, config.branch);
    if (state.remoteHeadAtStart && remoteNow && remoteNow !== state.remoteHeadAtStart) {
      stop("origin moved during the run", `origin/${config.branch} was ${state.remoteHeadAtStart}, now ${remoteNow}. Check who pushed before resuming.`, 1);
    }

    builderFailures = brief.result === "failed" ? builderFailures + 1 : 0;
    if (builderFailures >= limits.maxBuilderFailuresInARow) stop("builder failed twice in a row", `Last brief: ${brief.summary}`, 1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
