"use no memo";

import type { TableLabels } from "@adapttable/core";
import {
  type FeatureListEntry,
  type FeatureLocaleLabels,
  featureLocaleLabelsOf,
  type LocalizedFeature,
  reportFailure,
  sameItems,
} from "@adapttable/core/binding";
import { loadLabels } from "@adapttable/i18n";
import { loadTableLabels } from "@adapttable/i18n/table-labels";
import { useEffect, useState } from "react";

export {
  type KitEnvironment,
  withKitEnvironment,
} from "@adapttable/core/binding";

/** Loads one language's strings, with the composed features' own. */
type LoadLocale<TLabels> = (
  locale: string,
  features: readonly FeatureLocaleLabels[]
) => Promise<TLabels | undefined>;

/**
 * One language's strings, loaded the first time `locale` is seen and again
 * when the features that bring strings of their own change. Until a load
 * settles the strings last loaded for that locale stay.
 */
function useLoadedLabels<TLabels>(
  locale: string | undefined,
  load: LoadLocale<TLabels>,
  features: readonly FeatureLocaleLabels[]
): TLabels | undefined {
  const [loaded, setLoaded] = useState<{
    readonly locale: string;
    readonly labels: TLabels | undefined;
  }>();
  useEffect(() => {
    if (locale === undefined) return;
    let current = true;
    // A language that fails to load keeps the current copy; the next
    // locale change, or a remount, asks again.
    load(locale, features).then(
      (labels) => {
        if (current) setLoaded({ locale, labels });
      },
      (error: unknown) => {
        reportFailure(`labels for "${locale}" did not load`, error);
      }
    );
    return () => {
      current = false;
    };
  }, [locale, load, features]);
  return locale !== undefined && loaded?.locale === locale
    ? loaded.labels
    : undefined;
}

const NO_FEATURE_LOADERS: readonly FeatureLocaleLabels[] = [];

/** Every string of a language, whatever the table composes. */
const loadComplete: LoadLocale<Required<TableLabels>> = (locale) =>
  loadLabels(locale);

/**
 * Chrome labels for a UI library's locale, loaded on demand.
 *
 * Only the matching language's labels are fetched, the first time that
 * locale is seen, so a table whose library stays on its default locale
 * carries no label data. Until they arrive, and for a language
 * `@adapttable/i18n` has no labels for, the result is `undefined` and the
 * table keeps its current copy. Pass `undefined` when the host already
 * supplies labels, so nothing is fetched.
 *
 * @param locale - The library's BCP 47 locale tag, or `undefined`.
 * @returns The loaded labels for `locale`, or `undefined`.
 *
 * @public
 */
export function useLocaleLabels(
  locale: string | undefined
): Required<TableLabels> | undefined {
  return useLoadedLabels(locale, loadComplete, NO_FEATURE_LOADERS);
}

/**
 * A kit table's labels for its UI library's locale, loaded on demand.
 *
 * Fetches the language's table strings and, in the same step, the strings of
 * each composed feature that brings its own, such as the assistant. A table
 * without those features never downloads them. Otherwise it behaves as
 * {@link useLocaleLabels} does.
 *
 * @param locale - The library's BCP 47 locale tag, or `undefined`.
 * @param features - The table's `features`.
 * @returns The loaded labels for `locale`, or `undefined`.
 *
 * @public
 */
export function useKitLocaleLabels(
  locale: string | undefined,
  features: readonly FeatureListEntry<LocalizedFeature>[] | undefined
): TableLabels | undefined {
  // A host builds `features` inline, so the loaders are compared item by
  // item: the same ones in a new array load nothing again.
  const found = featureLocaleLabelsOf(features);
  const [loaders, setLoaders] = useState(found);
  if (!sameItems(loaders, found)) setLoaders(found);
  return useLoadedLabels(locale, loadTableLabels, loaders);
}
