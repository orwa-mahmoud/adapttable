/**
 * `@adapttable/i18n/table-labels` — a language's strings without the assistant's, loaded on demand.
 *
 * An entry of its own, so code that reaches it through a dynamic import
 * brings this loader and no other.
 *
 * @packageDocumentation
 */
export type { AssistantLocaleLabels, TableLocaleLabels } from "./halves";
export { loadTableLabels } from "./loadTableLabels";

// Types this entry's own signatures hand back, named from their owning entry.
export type { TableLabels } from "@adapttable/core";
export type {
  ASSISTANT_LABELS,
  FeatureLocaleLabels,
} from "@adapttable/core/binding";
