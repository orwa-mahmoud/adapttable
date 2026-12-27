import {
  type KitEnvironment,
  useKitLocaleLabels,
} from "@adapttable/vue/adapter";
import { computed, type ComputedRef } from "vue";

import { useArkLocaleContext } from "./controls/direction";

/** The table's `features`, read when the language loads. */
type KitFeatures = Parameters<typeof useKitLocaleLabels>[1];

/**
 * Ark UI locale provider.
 *
 * A provider always carries a locale and the direction its script reads in,
 * and that pair wins over the page. No provider stays unset, so a
 * right-to-left page still reaches the table. Ark UI has no app-wide size or
 * motion switch. A language AdaptTable has no labels for keeps the current
 * copy.
 */
export function useArkLibrary(
  features: KitFeatures
): ComputedRef<KitEnvironment> {
  const context = useArkLocaleContext();
  return useKitLocaleLabels(
    computed(() => {
      if (context === undefined) return {};
      const { dir, locale } = context.value;
      return { dir, locale: locale === "" ? undefined : locale };
    }),
    features
  );
}
