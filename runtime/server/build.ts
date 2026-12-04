// Shared by preview requests and AI checks: never serve a stale successful bundle after a failed build.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { spawn } from "node:child_process";
import { buildConfig } from "./adapters.ts";

export function buildInputs(root: string): string[] {
  const c = buildConfig(root);
  if (!c) return [];
  const out = new Set<string>();
  const walk = (path: string) => {
    const rel = relative(root, path).replace(/\\/g, "/");
    if (c.exclude.some(x => rel === x || rel.startsWith(x + "/")) || /(^|\/)(node_modules|\.git|\.inspector)(\/|$)/.test(rel)) return;
    if (!existsSync(path)) { out.add(rel); return; }
    if (statSync(path).isDirectory()) for (const f of readdirSync(path).sort()) walk(join(path, f));
    else out.add(rel);
  };
  c.inputs.forEach(p => walk(join(root, p)));
  return [...out].sort();
}
const states = new Map<string, { key?: string; error?: string; pending?: Promise<void> }>();
export async function ensureBuild(root: string): Promise<void> {
  const config = buildConfig(root);
  if (!config) return;
  let state = states.get(root);
  if (!state) { state = {}; states.set(root, state); }
  if (state.pending) { await state.pending; return ensureBuild(root); }
  const hash = createHash("sha256").update(JSON.stringify(config));
  for (const f of buildInputs(root)) hash.update(f).update(existsSync(join(root, f)) ? readFileSync(join(root, f)) : "<missing>");
  const key = hash.digest("hex");
  if (state.key === key) { if (state.error) throw new Error(state.error); return; }
  const current = state;
  current.pending = new Promise<void>((done, fail) => {
    const [bin, ...args] = config.command;
    const child = spawn(bin === "node" ? process.execPath : bin, args, { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    const take = (b: Buffer) => { output = (output + b).slice(-6000); };
    child.stdout.on("data", take); child.stderr.on("data", take);
    const timer = setTimeout(() => child.kill(), 120000);
    const finish = (error?: string) => { clearTimeout(timer); current.key = key; current.error = error; if (error) fail(new Error(error)); else done(); };
    child.once("error", e => finish(`Build could not start: ${e.message}`));
    child.once("close", code => finish(code === 0 ? (existsSync(join(root, config.publicDir, "index.html")) ? undefined : "Build completed but publicDir/index.html is missing") : `Build failed (exit ${code}): ${output}`));
  });
  try { await current.pending; } finally { current.pending = undefined; }
  return ensureBuild(root); // input may have changed while the compiler was running
}
