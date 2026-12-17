import { type KitEnvironment, useLocaleLabels } from "@adapttable/vue/adapter";
import { computed, type ComputedRef } from "vue";

import { useArkLocaleContext } from "./controls/direction";

/**
 * Ark UI locale provider.
 *
 * A provider always carries a locale and the direction its script reads in,
 * and that pair wins over the page. No provider stays unset, so a
 * right-to-left page still reaches the table. Ark UI has no app-wide size or
 * motion switch. A language AdaptTable has no labels for keeps the current
 * copy.
 */
export function useArkLibrary(): ComputedRef<KitEnvironment> {
  const context = useArkLocaleContext();
  return useLocaleLabels(
    computed(() => {
      if (context === undefined) return {};
      const { dir, locale } = context.value;
      return { dir, locale: locale === "" ? undefined : locale };
    })
  );
}
