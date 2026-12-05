// Release gates for the duo loop. Spec: docs/agents/01_DUO_LOOP_SPEC.md §6.
import { execFileSync } from "node:child_process";

/** Commands the builder may never run. Each is denied in both shells: a Bash-only deny was routed around via PowerShell. */
export const GATED_COMMANDS = Object.freeze([
  "git push",
  "git reset --hard",
  "git clean",
  "git remote",
  "git filter-branch",
  "vercel",
  "npx vercel",
  "gh",
  "npm publish",
  "npx npm publish",
]);

const SHELLS = Object.freeze(["Bash", "PowerShell"]);

/** @returns {string[]} values for `claude --disallowedTools` */
export function builderDenylist() {
  return SHELLS.flatMap((shell) => GATED_COMMANDS.map((cmd) => `${shell}(${cmd}:*)`));
}

/**
 * Gated commands among Claude Code permission denials (the loop stops on any, never retries around them).
 * @param {unknown} denials `permission_denials` from `claude -p --output-format json`
 * @returns {string[]}
 */
export function gateDenials(denials) {
  if (!Array.isArray(denials)) return [];
  return denials
    .filter((d) => d && SHELLS.includes(d.tool_name))
    .map((d) => `${d.tool_name}: ${String(d.tool_input?.command ?? "").trim()}`)
    .filter((line) => {
      const command = line.slice(line.indexOf(":") + 1).trim();
      return GATED_COMMANDS.some((g) => command === g || command.startsWith(`${g} `));
    });
}

/**
 * The remote branch head, read from the network so a push from anywhere is noticed.
 * @param {string} cwd
 * @param {string} branch
 * @returns {string|null} null when the remote can't be reached (the caller treats that as "unknown", not "moved")
 */
export function remoteHead(cwd, branch) {
  try {
    const out = execFileSync("git", ["ls-remote", "origin", `refs/heads/${branch}`], {
      cwd,
      encoding: "utf8",
      timeout: 30_000,
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    });
    return out.split(/\s+/)[0] || null;
  } catch {
    return null;
  }
}
