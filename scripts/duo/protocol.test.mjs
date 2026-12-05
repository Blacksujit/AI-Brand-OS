import { test } from "node:test";
import assert from "node:assert/strict";
import { extractJsonBlock, parseBrief, parseDirective, renderTemplate, summarizeHistory } from "./lib/protocol.mjs";
import { gateDenials, builderDenylist } from "./lib/gates.mjs";

test("extractJsonBlock prefers the last valid fenced block", () => {
  const text = 'plan\n```json\n{"a":1}\n```\nmore\n```json\n{"a":2}\n```\n';
  assert.deepEqual(extractJsonBlock(text), { a: 2 });
});

test("extractJsonBlock falls back to a bare object and skips broken fences", () => {
  assert.deepEqual(extractJsonBlock('```json\n{broken\n```\nfinal: {"status":"done"}'), { status: "done" });
  assert.equal(extractJsonBlock("no json here"), null);
  assert.equal(extractJsonBlock("[1,2]"), null);
});

test("parseDirective validates status, task and founder question", () => {
  assert.equal(parseDirective('{"status":"continue","task":""}').ok, false);
  assert.equal(parseDirective('{"status":"ship it"}').ok, false);
  assert.equal(parseDirective('{"status":"needs_founder"}').ok, false);
  const ok = parseDirective('```json\n{"status":"continue","task":" Add X ","acceptance":["tests pass",3,""]}\n```');
  assert.ok(ok.ok);
  assert.equal(ok.value.task, "Add X");
  assert.deepEqual(ok.value.acceptance, ["tests pass"]);
  assert.ok(parseDirective('{"status":"done"}').ok);
  assert.ok(parseDirective('{"status":"preview"}').ok);
});

test("parseBrief turns garbage into a failed brief instead of throwing", () => {
  const b = parseBrief("I did stuff");
  assert.equal(b.result, "failed");
  const good = parseBrief('{"result":"done","summary":"s","commit":"null","commands":[{"cmd":"npm test","outcome":"ok"},{"x":1}]}');
  assert.equal(good.result, "done");
  assert.equal(good.commit, null);
  assert.deepEqual(good.commands, [{ cmd: "npm test", outcome: "ok" }]);
  assert.equal(parseBrief('{"result":"great"}').result, "failed");
});

test("renderTemplate fills values and rejects unknown placeholders", () => {
  assert.equal(renderTemplate("Hi {{name}}", { name: "A" }), "Hi A");
  assert.throws(() => renderTemplate("{{missing}}", {}), /missing/);
});

test("summarizeHistory numbers steps from the start of history", () => {
  const d = (task) => ({ status: "continue", task, acceptance: [], review: "", founder_question: "" });
  const h = [{ directive: d("a"), brief: null }, { directive: d("b"), brief: { result: "done", summary: "ok", commit: "abc", commands: [], changed_files: [], questions: [] } }];
  const s = summarizeHistory(h, 1);
  assert.match(s, /^Step 2 \[continue\] task: b/);
  assert.match(s, /commit abc/);
  assert.equal(summarizeHistory([], 3), "(no previous steps)");
});

test("builder denylist covers both shells for every gated command", () => {
  const list = builderDenylist();
  for (const cmd of ["git push", "vercel", "gh", "npm publish"]) {
    assert.ok(list.includes(`Bash(${cmd}:*)`), cmd);
    assert.ok(list.includes(`PowerShell(${cmd}:*)`), cmd);
  }
});

test("gateDenials flags only gated shell commands", () => {
  const denials = [
    { tool_name: "PowerShell", tool_input: { command: "git push origin main" } },
    { tool_name: "Bash", tool_input: { command: "npm test" } },
    { tool_name: "Write", tool_input: { file_path: "x" } },
  ];
  assert.deepEqual(gateDenials(denials), ["PowerShell: git push origin main"]);
  assert.deepEqual(gateDenials(undefined), []);
});
