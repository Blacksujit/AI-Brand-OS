// Puts one secret on Fly from the clipboard, so its value never appears on screen, in a file or in shell history.
// Usage: node scripts/fly-secret-paste.mjs NAME, then copy the value (before or after starting it).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { tokenIn } from "./netlify-to-fly-lib.mjs";

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const name = process.argv[2] ?? "";
if (!/^[A-Z][A-Z0-9_]+$/.test(name)) stop("Usage: node scripts/fly-secret-paste.mjs NAME (for example UPSTASH_REDIS_REST_TOKEN)");
if (process.platform !== "win32") stop("This script reads the Windows clipboard. Elsewhere use `fly secrets import`.");

const WAIT_SECONDS = 90;
console.log(`Waiting up to ${WAIT_SECONDS} seconds: copy the value of ${name} now.`);
const deadline = Date.now() + WAIT_SECONDS * 1000;
let value = null;
while (!value) {
  const clip = spawnSync("powershell.exe", ["-NoProfile", "-Command", "Get-Clipboard -Raw"], { encoding: "utf8" });
  // A failed read is usually another program holding the clipboard for a moment, so it is tried again.
  value = clip.status === 0 ? tokenIn(name, clip.stdout) : null;
  if (value) break;
  if (Date.now() > deadline) stop("No token was copied in time. Nothing was changed. Run this again, then copy the token.");
  await new Promise((done) => setTimeout(done, 1000));
}

const toml = readFileSync(join(import.meta.dirname, "..", "frontend", "fly.toml"), "utf8");
const app = /^app\s*=\s*"([^"]+)"/m.exec(toml)?.[1] ?? stop("frontend/fly.toml names no app.");
const installed = join(homedir(), ".fly", "bin", "flyctl.exe");
const result = spawnSync(existsSync(installed) ? installed : "flyctl", ["secrets", "import", "--app", app], {
  input: `${name}=${value}\n`,
  encoding: "utf8",
});
if (result.status !== 0) stop(`Fly refused ${name}:\n${`${result.stderr ?? result.error}`.replaceAll(value, "[hidden]")}`);

spawnSync("powershell.exe", ["-NoProfile", "-Command", "Set-Clipboard -Value ' '"]);
console.log(`${name} is on Fly (${app}) and the app has restarted. The clipboard is cleared.`);
