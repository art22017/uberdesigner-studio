// Running Claude Code for a part change: where the command is, one call (no tools, a JSON answer back), and what the
// call used.

import { existsSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { weigh } from "./savings.ts";
import { type Answer, parseAnswer } from "./answer.ts";
import { type Job, procs, type RunRequest, type Usage } from "./jobs.ts";
import { partSystem } from "./prompts.ts";
import { exec, withFacts } from "./site.ts";

// No clock decides when a change is too slow: the panel shows progress and advises, and the person can stop it.
// These are only a safety net for a run that hangs completely.
export const PART_TIMEOUT_MS = 60 * 60 * 1000;
export const PROJECT_TIMEOUT_MS = 60 * 60 * 1000;

// Where Claude Code usually lives; CLAUDE_BIN overrides, and a bare "claude" falls back to the PATH
export function findClaude(): string {
  if (process.env.CODEX_BIN) return process.env.CODEX_BIN;
  if (process.platform === "win32") {
    const paths = spawnSync("where.exe", ["codex"], { encoding: "utf8" }).stdout?.split(/\r?\n/).filter(Boolean) ?? [];
    for (const candidate of paths) {
      if (candidate.toLowerCase().endsWith(".exe")) return candidate;
      if (candidate.toLowerCase().endsWith(".cmd")) {
        const script = join(dirname(candidate), "node_modules", "@openai", "codex", "bin", "codex.js");
        if (existsSync(script)) return script;
      }
    }
  }
  return "codex";
}
export const PROJECT_TOOLS: string[] = [];
export type CliResult = { result?: string; is_error?: boolean };
export const usageOf = (_r: CliResult): Usage => ({ input: 0, output: 0, costUsd: 0, seconds: 0, weighted: 0 });

// Codex JSONL events are intentionally normalized here rather than interpreted as Claude events.
export async function askPart(prompt: string, r: RunRequest, j: Job, repairing = false): Promise<{ answer: Answer; usage: Usage }> {
  const cwd = join(tmpdir(), "design-inspector");
  mkdirSync(cwd, { recursive: true });
  let answer = "";
  let usage: Usage = { input: 0, output: 0, costUsd: 0, seconds: 0, weighted: 0 };
  const started = Date.now();
  const args = ["exec", "--json", "--skip-git-repo-check", "--sandbox", "read-only", "--ephemeral", "-c", `model_reasoning_effort="${r.effort}"`, ...(r.model && r.model !== "default" ? ["--model", r.model] : []), "-"];
  j.progress.phase = "thinking";
  const out = await exec(findClaude(), args, {
    cwd, input: `${withFacts(partSystem(), "Project facts:")}\n\nDo not use tools; answer only from the supplied context.\n\n${prompt}`,
    timeout: PART_TIMEOUT_MS, onSpawn: (c) => procs.set(j.id, c),
    onLine: (line) => {
      try {
        const ev = JSON.parse(line);
        if (ev.type === "item.completed" && ev.item?.type === "agent_message") { answer = ev.item.text || ""; j.progress.phase = "writing"; j.progress.written = answer.length; }
        if (ev.type === "turn.completed" && ev.usage) usage = { ...usage, input: ev.usage.input_tokens || 0, output: ev.usage.output_tokens || 0 };
        j.progress.lastAt = Date.now();
      } catch { /* ignore non-JSON output */ }
    },
  });
  procs.delete(j.id);
  if (j.stopped) throw new Error("Stopped. Nothing was changed.");
  if (out.code !== 0 || !answer) throw new Error((out.err.trim() || `Codex stopped without an answer (exit code ${out.code}).`).slice(0, 400));
  usage.seconds = Math.round((Date.now() - started) / 100) / 10;
  usage.weighted = usage.input + usage.output;
  try { return { answer: parseAnswer(answer), usage }; }
  catch (err) {
    if (repairing) throw err;
    const again = await askPart(`${prompt}\n\nReturn valid JSON only, with every string properly escaped.`, r, j, true);
    return { answer: again.answer, usage: addUsage(usage, again.usage) };
  }
}

export const addUsage = (a: Usage | undefined, b: Usage): Usage => ({
  input: (a?.input ?? 0) + b.input,
  output: (a?.output ?? 0) + b.output,
  costUsd: (a?.costUsd ?? 0) + b.costUsd,
  seconds: Math.round(((a?.seconds ?? 0) + b.seconds) * 10) / 10,
  turns: (a?.turns ?? 0) + 1,
  weighted: (a?.weighted ?? 0) + (b.weighted ?? 0),
});
