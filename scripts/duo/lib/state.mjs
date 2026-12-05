// Runtime files under .duo/ (gitignored). Spec: docs/agents/01_DUO_LOOP_SPEC.md §5.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * @typedef {{directive: import("./protocol.mjs").Directive, brief: import("./protocol.mjs").Brief|null, builderSession: string|null, previewUrl?: string|null}} Step
 * @typedef {{iteration: number, startedAt: string, remoteHeadAtStart: string|null, history: Step[]}} LoopState
 */

export class DuoStore {
  /** @param {string} root repo root */
  constructor(root) {
    this.dir = join(root, ".duo");
    mkdirSync(join(this.dir, "transcripts"), { recursive: true });
  }

  /** @param {string} name @returns {string} */
  path(name) {
    return join(this.dir, name);
  }

  /** @returns {string|null} */
  readGoal() {
    const p = this.path("GOAL.md");
    return existsSync(p) ? readFileSync(p, "utf8").trim() || null : null;
  }

  /** @param {string} goal */
  writeGoal(goal) {
    writeFileSync(this.path("GOAL.md"), `${goal.trim()}\n`, "utf8");
  }

  /** @returns {LoopState|null} */
  loadState() {
    const p = this.path("state.json");
    return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
  }

  /** @param {LoopState} state */
  saveState(state) {
    writeFileSync(this.path("state.json"), JSON.stringify(state, null, 2), "utf8");
  }

  /** @param {string} type @param {Record<string, unknown>} data */
  log(type, data = {}) {
    const line = { at: new Date().toISOString(), type, ...data };
    appendFileSync(this.path("log.ndjson"), `${JSON.stringify(line)}\n`, "utf8");
    const detail = Object.entries(data)
      .map(([k, v]) => `${k}=${typeof v === "string" ? v.slice(0, 160) : JSON.stringify(v)}`)
      .join(" ");
    console.log(`[duo ${line.at.slice(11, 19)}] ${type} ${detail}`);
  }

  /** @param {number} iteration @param {"director"|"builder"} who @param {string} prompt @param {string} reply */
  transcript(iteration, who, prompt, reply) {
    const name = `${String(iteration).padStart(3, "0")}-${who}.md`;
    writeFileSync(join(this.dir, "transcripts", name), `# Prompt\n\n${prompt}\n\n# Reply\n\n${reply}\n`, "utf8");
  }

  /** @param {string} reason @param {string} body */
  writeInbox(reason, body) {
    const text = `# Duo loop stopped: ${reason}\n\n${new Date().toISOString()}\n\n${body.trim()}\n\nLog: .duo/log.ndjson · Transcripts: .duo/transcripts/\n`;
    writeFileSync(this.path("INBOX.md"), text, "utf8");
  }

  /** @returns {boolean} */
  stopRequested() {
    return existsSync(this.path("STOP"));
  }
}
