import type { TableLabels } from "@adapttable/core";
import {
  type FeatureListEntry,
  type FeatureLocaleLabels,
  featureLocaleLabelsOf,
  type KitEnvironment,
  type LocalizedFeature,
  reportFailure,
  sameItems,
} from "@adapttable/core/binding";
import { loadLabels } from "@adapttable/i18n";
import { loadTableLabels } from "@adapttable/i18n/table-labels";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
  shallowRef,
  toValue,
  watch,
} from "vue";

/** Loads one language's strings, with the composed features' own. */
type LoadLocale = (
  locale: string,
  features: readonly FeatureLocaleLabels[]
) => Promise<TableLabels | undefined>;

/**
 * A kit environment with its labels filled from its locale. The language
 * loads the first time the locale is seen and again when the features that
 * bring strings of their own change; until a load settles, the strings last
 * loaded for that locale stay.
 */
function withLoadedLabels(
  environment: Readonly<Ref<KitEnvironment>>,
  load: LoadLocale,
  features: () => readonly FeatureLocaleLabels[]
): ComputedRef<KitEnvironment> {
  const loaded = shallowRef<{
    readonly locale: string;
    readonly labels: TableLabels | undefined;
  }>();
  watch(
    [
      () =>
        environment.value.labels === undefined
          ? environment.value.locale
          : undefined,
      features,
    ] as const,
    ([locale, loaders], previous, onCleanup) => {
      if (locale === undefined) return;
      // The same loaders in a new array load nothing again.
      const [loadedFor, loadedWith] = previous;
      if (locale === loadedFor && loadedWith && sameItems(loaders, loadedWith))
        return;
      let current = true;
      onCleanup(() => {
        current = false;
      });
      // A language that fails to load keeps the current copy; the next
      // locale change, or a remount, asks again.
      load(locale, loaders).then(
        (labels) => {
          if (current) loaded.value = { locale, labels };
        },
        (error: unknown) => {
          reportFailure(`labels for "${locale}" did not load`, error);
        }
      );
    },
    { immediate: true }
  );
  return computed(() => {
    const kit = environment.value;
    const found = loaded.value;
    return kit.labels === undefined &&
      found !== undefined &&
      found.locale === kit.locale
      ? { ...kit, labels: found.labels }
      : kit;
  });
}

const NO_FEATURE_LOADERS: readonly FeatureLocaleLabels[] = [];
const noFeatureLoaders = (): readonly FeatureLocaleLabels[] =>
  NO_FEATURE_LOADERS;

/** Every string of a language, whatever the table composes. */
const loadComplete: LoadLocale = (locale) => loadLabels(locale);

/**
 * Fills a kit environment's labels from its locale, loaded on demand.
 *
 * Only the matching language's labels are fetched, the first time that
 * locale is seen, so a library left on its default locale carries no label
 * data. Labels the kit set itself win. Until the labels arrive, and for a
 * language `@adapttable/i18n` has no labels for, `labels` stays unset and
 * the table keeps its current copy.
 */
export function useLocaleLabels(
  environment: Readonly<Ref<KitEnvironment>>
): ComputedRef<KitEnvironment> {
  return withLoadedLabels(environment, loadComplete, noFeatureLoaders);
}

/**
 * Fills a kit table's environment labels from its locale, loaded on demand.
 *
 * Fetches the language's table strings and, in the same step, the strings of
 * each composed feature that brings its own, such as the assistant. A table
 * without those features never downloads them. Otherwise it behaves as
 * {@link useLocaleLabels} does.
 *
 * @param environment - The kit's reading of its UI library.
 * @param features - The table's `features`.
 */
export function useKitLocaleLabels(
  environment: Readonly<Ref<KitEnvironment>>,
  features: () => MaybeRefOrGetter<
    readonly FeatureListEntry<LocalizedFeature>[] | undefined
  >
): ComputedRef<KitEnvironment> {
  return withLoadedLabels(environment, loadTableLabels, () =>
    featureLocaleLabelsOf(toValue(features()))
  );
}

export {
  type KitEnvironment,
  withKitEnvironment,
} from "@adapttable/core/binding";
