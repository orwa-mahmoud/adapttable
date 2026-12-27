import type { LocalizedFeature } from "@adapttable/core/binding";
import { loadAssistantLabels } from "@adapttable/i18n/assistant-labels";

/**
 * A kit's assistant or approval feature that also brings its strings in the
 * UI library's language.
 *
 * A kit that follows its library's language wraps both features, so a table
 * that composes one loads the assistant's strings beside its own. A kit that
 * follows no library language leaves its features as they are, and carries
 * no loader.
 *
 * @param feature - The kit's assistant or approval feature.
 * @returns The feature, with the loader of the assistant's strings.
 *
 * @public
 */
export function withAssistantLocaleLabels<TFeature extends LocalizedFeature>(
  feature: TFeature
): TFeature {
  return { ...feature, localeLabels: loadAssistantLabels };
}
