import { test } from "node:test";
import assert from "node:assert/strict";
import { CSP_REPORT_MAX_BYTES, summarizeCspReports } from "./cspReport.ts";

test("reads the old report-uri format and keeps only the origin of what was blocked", () => {
  const body = JSON.stringify({
    "csp-report": {
      "document-uri": "https://plainspoke.sujit.top/try?code=secret#x",
      "violated-directive": "script-src-elem",
      "effective-directive": "script-src-elem",
      "blocked-uri": "https://evil.example/path/x.js?token=abc",
    },
  });
  assert.deepEqual(summarizeCspReports(body), [
    { directive: "script-src-elem", blocked: "https://evil.example", page: "/try" },
  ]);
});

test("reads the Reporting API format (a list)", () => {
  const body = JSON.stringify([
    {
      type: "csp-violation",
      body: { documentURL: "https://x.test/brief", effectiveDirective: "img-src", blockedURL: "data" },
    },
    { type: "deprecation", body: {} },
  ]);
  assert.deepEqual(summarizeCspReports(body), [{ directive: "img-src", blocked: "data", page: "/brief" }]);
});

test("keywords like inline and eval pass through; odd values are cut short", () => {
  const body = JSON.stringify({
    "csp-report": { "effective-directive": "x".repeat(500), "blocked-uri": "inline", "document-uri": "nope" },
  });
  const [line] = summarizeCspReports(body);
  assert.equal(line?.blocked, "inline");
  assert.equal(line?.page, "");
  assert.equal(line?.directive.length, 64);
});

test("a posted value cannot add lines to the log", () => {
  const body = JSON.stringify({
    "csp-report": { "effective-directive": "img-src\n[csp] forged", "blocked-uri": "inline\r\nx", "document-uri": "" },
  });
  const [line] = summarizeCspReports(body);
  assert.equal(line?.directive, "img-src[csp] forged");
  assert.equal(line?.blocked, "inlinex");
});

test("junk, empty and oversized bodies give nothing", () => {
  assert.deepEqual(summarizeCspReports(""), []);
  assert.deepEqual(summarizeCspReports("not json"), []);
  assert.deepEqual(summarizeCspReports("42"), []);
  assert.deepEqual(summarizeCspReports(JSON.stringify({ other: 1 })), []);
  const big = JSON.stringify({ "csp-report": { "blocked-uri": "x".repeat(CSP_REPORT_MAX_BYTES) } });
  assert.deepEqual(summarizeCspReports(big), []);
});

test("at most 5 reports are kept from one request", () => {
  const one = { type: "csp-violation", body: { effectiveDirective: "img-src", blockedURL: "data", documentURL: "https://x.test/" } };
  assert.equal(summarizeCspReports(JSON.stringify(Array(20).fill(one))).length, 5);
});
