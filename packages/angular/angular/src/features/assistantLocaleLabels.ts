import type { FeatureLocaleLabels } from "@adapttable/core/binding";

/**
 * The assistant's strings in the kit library's language. The loader arrives
 * with the first table that names a locale and composes the assistant or the
 * approval strip, the way the table's own strings do.
 */
export const assistantLocaleLabels: FeatureLocaleLabels = async (locale) => {
  const { loadAssistantLabels } =
    await import("@adapttable/i18n/assistant-labels");
  return loadAssistantLabels(locale);
};
