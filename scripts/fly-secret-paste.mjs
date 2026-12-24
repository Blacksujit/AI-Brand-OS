// Puts one secret on Fly from the clipboard, so its value never appears on screen, in a file or in shell history.
// Usage: copy the value, then run: node scripts/fly-secret-paste.mjs NAME
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const name = process.argv[2] ?? "";
if (!/^[A-Z][A-Z0-9_]+$/.test(name)) stop("Usage: node scripts/fly-secret-paste.mjs NAME (for example UPSTASH_REDIS_REST_TOKEN)");
if (process.platform !== "win32") stop("This script reads the Windows clipboard. Elsewhere use `fly secrets import`.");

const clip = spawnSync("powershell.exe", ["-NoProfile", "-Command", "Get-Clipboard -Raw"], { encoding: "utf8" });
if (clip.status !== 0) stop("Could not read the clipboard.");
const value = clip.stdout.trim();
// One unbroken run of plain characters: catches an empty clipboard, a copied sentence, a NAME=value line or a web address.
if (!/^[A-Za-z0-9_\-+/.]{20,}={0,2}$/.test(value)) {
  stop("The clipboard does not hold a single token. Copy only the value, with no quotes or name, and run this again. Nothing was changed.");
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
