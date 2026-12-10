/**
 * Load the row window on demand when the measured count says to.
 *
 * The virtualize module stays out of a plain table's first load. A host
 * that already composed `virtualize` keeps that feature. The direct rows
 * stay up while the module is pending and after it fails. A failed module
 * URL is not retried in the same document.
 */
import { devWarn } from "@adapttable/core/binding";
import {
  explicitWindowChoice,
  flattenFeatures,
  windowByDefault,
} from "@adapttable/core/binding";
import {
  computed,
  type MaybeRefOrGetter,
  shallowRef,
  toValue,
  watch,
} from "vue";

import type { UseDataTableShellOptions } from "../shell/shellContract";
import type { StaticTableFeature } from "./tableFeature";

let windowFeature: Promise<StaticTableFeature | undefined> | undefined;

function loadWindowFeature(): Promise<StaticTableFeature | undefined> {
  windowFeature ??= import("./windowLoader")
    .then((mod) => mod.virtualize())
    .catch((error: unknown) => {
      const detail =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      devWarn(
        `The row window did not load. Reload the page to try again.\n${detail}`
      );
      return undefined;
    });
  return windowFeature;
}

/** Facts the shell read from the live source and the published models. */
interface DefaultWindowFacts {
  readonly rowCount: number;
  readonly grouped: boolean;
  readonly tree: boolean;
  readonly fullDataset: boolean;
  readonly paged: boolean;
}

/**
 * The host's features, plus the window feature when this table should window
 * and the host did not compose one.
 *
 * @param options - The shell options.
 * @param facts - The source length, the published models, and the source's
 *   pagination. Zero rows until the shell's first reconcile.
 */
export function useDefaultWindowFeatures<TRow>(
  options: MaybeRefOrGetter<UseDataTableShellOptions<TRow>>,
  facts: MaybeRefOrGetter<DefaultWindowFacts>,
  /** Cards, or the phone viewport: the layout the table paints. */
  mobileLayout: MaybeRefOrGetter<boolean>,
  /** A host mode draws in place of the rows and cards. */
  hostView: MaybeRefOrGetter<boolean>
) {
  const loaded = shallowRef<StaticTableFeature | undefined>();
  const needsLoad = computed(() => {
    if (toValue(hostView)) return false;
    const current = toValue(options);
    const host = toValue(current.features);
    const flat = host ? flattenFeatures(host) : undefined;
    const reported = toValue(facts);
    const layout = toValue(mobileLayout) ? "mobile" : "desktop";
    const wanted = windowByDefault({
      binding: "vue",
      layout,
      rowCount: reported.rowCount,
      explicit: explicitWindowChoice(undefined, flat),
      paged: reported.paged,
      grouped: reported.grouped,
      tree: reported.tree,
      fullDataset: reported.fullDataset,
    });
    const already =
      flat?.some((feature) => feature.id === "virtualize") === true;
    return wanted && !already;
  });
  watch(
    needsLoad,
    (load, _previous, onCleanup) => {
      if (!load || typeof document === "undefined") return;
      let live = true;
      onCleanup(() => {
        live = false;
      });
      void loadWindowFeature().then((feature) => {
        if (live && feature) loaded.value = feature;
      });
    },
    { immediate: true }
  );
  return computed(() => {
    const host = toValue(toValue(options).features) ?? [];
    const feature = needsLoad.value ? loaded.value : undefined;
    return feature === undefined ? host : [...host, feature];
  });
}
