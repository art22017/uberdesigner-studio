import type { Part } from "./parts";
import type { Mode } from "./jobs";

// A rendered object outside the map has no source snippets yet. Let the project agent find them.
export const modeOf = (part: Pick<Part, "id" | "edit">, manual?: string[] | null): Mode =>
  part.id === "site" || (!part.edit.length && !manual?.length) ? "project" : "part";

export function selectedContext(part: Pick<Part, "id" | "label" | "targets">, pathname: string): string {
  if (part.id === "site") return "";
  return `Selected element (its source is not mapped yet): ${JSON.stringify({ name: part.label, page: pathname, selectors: (part.targets ?? []).flatMap(t => t.selector ? [t.selector] : []) })}\nLocate the original source for this element. Keep edits focused on the user's request; selecting an element does not ask for a site-wide redesign.`;
}
