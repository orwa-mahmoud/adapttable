import {
  type KitEnvironment,
  useKitLocaleLabels,
} from "@adapttable/vue/adapter";
import {
  computed,
  type ComputedRef,
  inject,
  type InjectionKey,
  type Ref,
} from "vue";

/** The table's `features`, read when the language loads. */
type KitFeatures = Parameters<typeof useKitLocaleLabels>[1];

interface NuxtLocale {
  readonly code?: string;
  readonly dir?: "ltr" | "rtl";
}

/**
 * The key `UApp` provides its locale under: Nuxt UI registers it as a global
 * symbol, so it resolves the same under every module condition, `require`
 * included, without loading Nuxt UI's composables.
 */
const NUXT_LOCALE = Symbol.for("nuxt-ui.locale-context") as InjectionKey<
  Ref<NuxtLocale | undefined>
>;

/**
 * Whether the drawing component stands under a `UApp`, which holds the
 * provider Nuxt UI's tooltip needs. Read it while rendering.
 */
export function underNuxtApp(): boolean {
  // A default, even an absent one, keeps a missing `UApp` from warning.
  return inject(NUXT_LOCALE, undefined) !== undefined;
}

/**
 * Nuxt UI `UApp` locale.
 *
 * A locale or an explicit `dir` wins over the page. An app that sets neither
 * stays unset, so a right-to-left page still reaches the table. Nuxt UI has
 * no app-wide size or motion switch. A language AdaptTable has no labels for
 * keeps the current copy.
 */
export function useNuxtLibrary(
  features: KitFeatures
): ComputedRef<KitEnvironment> {
  const provided = inject(NUXT_LOCALE, undefined);
  return useKitLocaleLabels(
    computed(() => {
      const locale = provided?.value;
      if (!locale) return {};
      const tag =
        typeof locale.code === "string" && locale.code !== ""
          ? locale.code
          : undefined;
      return {
        dir:
          locale.dir === "rtl" || locale.dir === "ltr" ? locale.dir : undefined,
        locale: tag,
      };
    }),
    features
  );
}
