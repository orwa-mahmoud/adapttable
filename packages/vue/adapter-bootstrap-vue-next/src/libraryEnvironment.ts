import { type KitEnvironment, useLocaleLabels } from "@adapttable/vue/adapter";
import { computed, type ComputedRef } from "vue";

/**
 * BootstrapVue Next has no provider for a locale or a size, and Bootstrap
 * takes its direction and theme from the page (`dir`, `data-bs-theme`). The
 * table keeps the page direction, its own labels and its own density; pass
 * `locale`, `dir` and `density` to `DataTable` to set them. Its colours,
 * radius and fonts follow Bootstrap's `--bs-*` variables.
 */
export function useBootstrapVueNextLibrary(): ComputedRef<KitEnvironment> {
  return useLocaleLabels(computed((): KitEnvironment => ({})));
}
