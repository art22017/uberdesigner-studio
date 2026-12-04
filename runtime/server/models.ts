import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const EFFORT_NAMES = ["none", "minimal", "low", "medium", "high", "xhigh", "max", "ultra"];
export type ModelOption = { id: string; label: string; efforts: string[]; defaultEffort: string };
// Codex maintains this catalog for its signed-in account. Do not copy model names into the UI.
export function modelCatalog(home = process.env.CODEX_HOME || join(homedir(), ".codex")): { models: ModelOption[]; warning?: string } {
  try {
    const catalog = JSON.parse(readFileSync(join(home, "models_cache.json"), "utf8"));
    if (!Array.isArray(catalog.models)) throw new Error("Missing model catalog");
    const models: ModelOption[] = [];
    for (const m of catalog.models) {
      if (m.visibility !== "list" || typeof m.slug !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(m.slug)) continue;
      const efforts = (Array.isArray(m.supported_reasoning_levels) ? m.supported_reasoning_levels : []).map((r: { effort?: unknown }) => r.effort).filter((e: unknown): e is string => typeof e === "string" && EFFORT_NAMES.includes(e));
      models.push({ id: m.slug, label: typeof m.display_name === "string" ? m.display_name : m.slug, efforts, defaultEffort: efforts.includes(m.default_reasoning_level) ? m.default_reasoning_level : efforts[0] || "medium" });
    }
    return { models, ...(!models.length ? { warning: "Codex's saved model catalog is empty. You can enter a model ID." } : {}) };
  } catch { return { models: [], warning: "Codex's saved model catalog is unavailable. Open Codex to refresh it, or enter a model ID." }; }
}
