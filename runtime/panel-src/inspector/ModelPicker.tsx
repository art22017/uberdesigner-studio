import { useEffect, useState } from "react";
import { api } from "./api";
import type { Settings } from "./change";
import styles from "./Editor.module.css";

type Model = { id: string; label: string; efforts: string[]; defaultEffort: string };
const ALL_EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max", "ultra"];
const effortLabel = (e: string) => ({ none: "No reasoning", minimal: "Minimal effort", low: "Low effort", medium: "Medium effort", high: "High effort", xhigh: "Extra high effort", max: "Max effort", ultra: "Ultra effort" })[e] || e;

export function ModelPicker({ settings, onSettings }: { settings: Settings; onSettings: (s: Settings) => void }) {
  const [models, setModels] = useState<Model[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [warning, setWarning] = useState("");
  const [manual, setManual] = useState(false);
  useEffect(() => {
    let active = true;
    api("/__inspector/models").then(r => { if (!r.ok) throw new Error(); return r.json(); }).then((data: { models: Model[]; warning?: string }) => {
      if (!active) return;
      setModels(data.models); setWarning(data.warning || ""); setLoaded(true);
    }).catch(() => { if (active) { setWarning("Couldn't load models. Enter a model ID or reload to retry."); setLoaded(true); } });
    return () => { active = false; };
  }, []);
  const selected = models.find(m => m.id === settings.model);
  const custom = manual || (loaded && settings.model !== "default" && !selected);
  const efforts = selected?.efforts.length ? selected.efforts : ALL_EFFORTS;
  useEffect(() => {
    if (selected?.efforts.length && !selected.efforts.includes(settings.effort)) onSettings({ ...settings, effort: selected.defaultEffort });
  }, [selected, settings.effort]);
  const choose = (id: string) => {
    if (id === "__custom__") { setManual(true); onSettings({ ...settings, model: "" }); return; }
    setManual(false);
    const model = models.find(m => m.id === id);
    onSettings({ ...settings, model: id, effort: model?.efforts.length && !model.efforts.includes(settings.effort) ? model.defaultEffort : settings.effort });
  };
  return <>
    <select value={custom ? "__custom__" : settings.model} onChange={ev => choose(ev.target.value)} aria-label="Model" title="Models from the installed Codex catalog">
      <option value="default">From Codex settings</option>
      {!loaded && settings.model !== "default" && <option value={settings.model}>{settings.model}</option>}
      {models.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
      <option value="__custom__">Other model…</option>
    </select>
    {custom && <input className={styles.modelId} aria-label="Custom model ID" placeholder="Model ID" value={settings.model} onChange={ev => onSettings({ ...settings, model: ev.target.value.trim() })} spellCheck={false} autoComplete="off" pattern="[a-zA-Z0-9][a-zA-Z0-9._-]*" title="Exact model ID, for example from your Codex configuration" />}
    <select value={settings.effort} onChange={ev => onSettings({ ...settings, effort: ev.target.value })} aria-label="Effort">
      {efforts.map(e => <option key={e} value={e}>{effortLabel(e)}</option>)}
    </select>
    {warning && <span className={styles.modelWarning} role="status">{warning}</span>}
  </>;
}
