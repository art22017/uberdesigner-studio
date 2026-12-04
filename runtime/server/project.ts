// A whole-site change: Claude Code works as an agent in the project (reads, edits, adds packages, typechecks),
// streaming its steps.

import { ensureBuild } from "./build.ts";
import { ROOT } from "./site.ts";
import { type CliResult, findClaude, PROJECT_TIMEOUT_MS, PROJECT_TOOLS, usageOf } from "./claude.ts";
import { learn, predict } from "./estimates.ts";
import { markPoint, recordOutside } from "./history.ts";
import { type Job, procs, type RunRequest } from "./jobs.ts";
import { designSnapshot, syncMap, touchMap } from "./map-store.ts";
import { projectSystem } from "./prompts.ts";
import { editableFiles, exec, readSite, rel, withFacts } from "./site.ts";

export function describeTool(name: string, input: Record<string, unknown>): string {
  switch (name) {
    case "Read":
      return `Reading ${rel(input.file_path)}`;
    case "Edit":
      return `Editing ${rel(input.file_path)}`;
    case "Write":
      return `Writing ${rel(input.file_path)}`;
    case "Bash":
      return `Running ${String(input.command ?? "")}`;
    case "Glob":
    case "Grep":
      return `Searching ${String(input.pattern ?? "")}`;
    default:
      return name;
  }
}

export async function runProject(j: Job, r: RunRequest) {
  await recordOutside();
  markPoint("Before a whole-site change"); // the one change that can touch everything
  const mapBefore = readSite("inspector.map.json");
  const designBefore = designSnapshot();
  j.eta = predict(r.model, "project", 0);
  const context = r.part && r.part !== "Whole site" ? `The owner picked this part on the page: ${r.part}.\nWhat the build prompt says about it:\n${r.prompt}\n\n` : "";
  const prompt = `${context}Request:\n${r.request.trim()}`;
  const args = ["exec", "--json", "--skip-git-repo-check", "--dangerously-bypass-approvals-and-sandbox", "-c", `model_reasoning_effort="${r.effort}"`, ...(r.model && r.model !== "default" ? ["--model", r.model] : []), ...(r.session ? ["resume", r.session] : []), "-"];
  let summary = "";
  let completed = false;
  const started = Date.now();
  const out = await exec(findClaude(), args, {
    input: `${withFacts(projectSystem(), "Where things are in this project:")}\n\n${prompt}`,
    timeout: PROJECT_TIMEOUT_MS, onSpawn: (c) => procs.set(j.id, c),
    onLine: (line) => {
      j.progress.lastAt = Date.now(); j.progress.phase = "working";
      try {
        const ev = JSON.parse(line);
        if (ev.type === "thread.started") j.session = ev.thread_id;
        if (ev.type === "item.completed" && ev.item?.type === "agent_message") { summary = ev.item.text || ""; j.log.push(summary.slice(0, 300)); }
        if (ev.type === "item.started" && ev.item?.type === "command_execution") j.log.push(`Running ${String(ev.item.command || "").slice(0, 200)}`);
        if (ev.type === "turn.completed") { completed = true; j.usage = { input: ev.usage?.input_tokens || 0, output: ev.usage?.output_tokens || 0, costUsd: 0, seconds: Math.round((Date.now() - started) / 100) / 10, weighted: (ev.usage?.input_tokens || 0) + (ev.usage?.output_tokens || 0) }; }
      } catch { /* ignore non-JSON output */ }
    },
  });
  procs.delete(j.id);
  if (j.stopped) throw new Error("Stopped. Changes made so far can be undone in History.");
  if (out.code !== 0 || !completed) throw new Error((out.err.trim() || `Codex stopped without a result (exit code ${out.code}).`).slice(0, 400));
  j.summary = summary;
  await ensureBuild(ROOT);
  const kept = syncMap(designBefore, editableFiles(), { request: j.request });
  if (kept.length) j.log.push(`Layers kept in step: ${kept.join("; ")}`);
  if (readSite("inspector.map.json") !== mapBefore) {
    j.mapChanged = true;
    touchMap();
  }
  learn(r.model, "project", 0, j);
}
