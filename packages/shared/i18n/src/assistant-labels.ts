/**
 * `@adapttable/i18n/assistant-labels` — the strings the assistant and its proposals draw, loaded on demand.
 *
 * An entry of its own, so code that reaches it through a dynamic import
 * brings this loader and no other.
 *
 * @packageDocumentation
 */
export type { AssistantLocaleLabels } from "./halves";
export { loadAssistantLabels } from "./loadAssistantLabels";
