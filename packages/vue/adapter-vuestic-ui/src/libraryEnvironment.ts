import { type KitEnvironment, useLocaleLabels } from "@adapttable/vue/adapter";
import { computed, type ComputedRef } from "vue";

/**
 * Vuestic UI's global config sets colours and component defaults, not a
 * direction, a locale or a size the table can read. The table keeps the page
 * direction, its own labels and its own density; pass `locale`, `dir` and
 * `density` to `DataTable` to set them. Its colours follow Vuestic's colour
 * preset through the `--va-*` properties `createVuestic()` sets.
 */
export function useVuesticUiLibrary(): ComputedRef<KitEnvironment> {
  return useLocaleLabels(computed((): KitEnvironment => ({})));
}
