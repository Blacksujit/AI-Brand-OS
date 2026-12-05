// Pure protocol helpers for the duo loop: no I/O, no process access. Spec: docs/agents/01_DUO_LOOP_SPEC.md §4.

/** @typedef {"continue"|"preview"|"done"|"needs_founder"} DirectiveStatus */
/** @typedef {{status: DirectiveStatus, task: string, acceptance: string[], review: string, founder_question: string}} Directive */
/** @typedef {"done"|"blocked"|"failed"} BriefResult */
/** @typedef {{result: BriefResult, summary: string, commands: {cmd: string, outcome: string}[], commit: string|null, changed_files: string[], questions: string[]}} Brief */

const DIRECTIVE_STATUSES = new Set(["continue", "preview", "done", "needs_founder"]);
const BRIEF_RESULTS = new Set(["done", "blocked", "failed"]);

/**
 * Returns the last JSON object in a model reply: a ```json fenced block if present, else the last {...} span.
 * @param {string} text
 * @returns {unknown|null}
 */
export function extractJsonBlock(text) {
  const fenced = [...text.matchAll(/```(?:json)?\s*\n([\s\S]*?)```/g)].map((m) => m[1]);
  for (const candidate of fenced.reverse()) {
    const parsed = tryParse(candidate);
    if (parsed !== null) return parsed;
  }
  const end = text.lastIndexOf("}");
  for (let start = text.lastIndexOf("{", end); start >= 0; start = text.lastIndexOf("{", start - 1)) {
    const parsed = tryParse(text.slice(start, end + 1));
    if (parsed !== null) return parsed;
  }
  return null;
}

/** @param {string} s @returns {unknown|null} */
function tryParse(s) {
  try {
    const value = JSON.parse(s.trim());
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/** @param {unknown} v @returns {string} */
const str = (v) => (typeof v === "string" ? v.trim() : "");
/** @param {unknown} v @returns {string[]} */
const strList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim()) : []);

/**
 * @param {string} text director reply
 * @returns {{ok: true, value: Directive} | {ok: false, error: string}}
 */
export function parseDirective(text) {
  const raw = /** @type {Record<string, unknown>|null} */ (extractJsonBlock(text));
  if (!raw) return { ok: false, error: "no JSON object in the director reply" };
  const status = str(raw.status);
  if (!DIRECTIVE_STATUSES.has(status)) return { ok: false, error: `unknown status "${status}"` };
  const task = str(raw.task);
  if (status === "continue" && !task) {
    return { ok: false, error: "status continue needs a task" };
  }
  const founderQuestion = str(raw.founder_question);
  if (status === "needs_founder" && !founderQuestion) return { ok: false, error: "needs_founder needs founder_question" };
  return {
    ok: true,
    value: {
      status: /** @type {DirectiveStatus} */ (status),
      task,
      acceptance: strList(raw.acceptance),
      review: str(raw.review),
      founder_question: founderQuestion,
    },
  };
}

/**
 * A missing or malformed brief is reported as a failed step, never thrown.
 * @param {string} text builder reply
 * @returns {Brief}
 */
export function parseBrief(text) {
  const raw = /** @type {Record<string, unknown>|null} */ (extractJsonBlock(text));
  if (!raw) {
    return { result: "failed", summary: `No brief JSON. Reply tail: ${text.slice(-600)}`, commands: [], commit: null, changed_files: [], questions: [] };
  }
  const result = str(raw.result);
  const commands = Array.isArray(raw.commands)
    ? raw.commands
        .filter((c) => c && typeof c === "object")
        .map((c) => ({ cmd: str(/** @type {any} */ (c).cmd), outcome: str(/** @type {any} */ (c).outcome) }))
        .filter((c) => c.cmd)
    : [];
  const commit = str(raw.commit);
  return {
    result: BRIEF_RESULTS.has(result) ? /** @type {BriefResult} */ (result) : "failed",
    summary: str(raw.summary),
    commands,
    commit: commit && commit !== "null" ? commit : null,
    changed_files: strList(raw.changed_files),
    questions: strList(raw.questions),
  };
}

/**
 * Fills {{name}} placeholders. Unknown placeholders are an error so a template typo never ships silently.
 * @param {string} template
 * @param {Record<string, string>} vars
 * @returns {string}
 */
export function renderTemplate(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in vars)) throw new Error(`template placeholder {{${name}}} has no value`);
    return vars[name];
  });
}

/**
 * Compact text of recent history for the director (newest last).
 * @param {{directive: Directive, brief: Brief|null}[]} history
 * @param {number} keep
 * @returns {string}
 */
export function summarizeHistory(history, keep) {
  const recent = history.slice(-keep);
  if (recent.length === 0) return "(no previous steps)";
  const offset = history.length - recent.length;
  return recent
    .map((h, i) => {
      const n = offset + i + 1;
      const b = h.brief;
      const brief = b ? `${b.result}: ${b.summary}${b.commit ? ` (commit ${b.commit})` : ""}` : "(no brief)";
      return `Step ${n} [${h.directive.status}] task: ${h.directive.task || "-"}\n  → ${brief}`;
    })
    .join("\n");
}
