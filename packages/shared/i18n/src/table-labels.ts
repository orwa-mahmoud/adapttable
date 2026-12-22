/**
 * `@adapttable/i18n/table-labels` — a language's strings without the assistant's, loaded on demand.
 *
 * An entry of its own, so code that reaches it through a dynamic import
 * brings this loader and no other.
 *
 * @packageDocumentation
 */
export type { TableLocaleLabels } from "./halves";
export { loadTableLabels } from "./loadTableLabels";
