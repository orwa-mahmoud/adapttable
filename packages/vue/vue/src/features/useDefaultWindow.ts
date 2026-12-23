/**
 * Load the row window on demand when the measured count says to.
 *
 * The virtualize module stays out of a plain table's first load. A host
 * that already composed `virtualize` keeps that feature. While the module is
 * on the way the table is told so, and draws its first screenful. After it
 * fails the table draws every row. A failed module URL is not retried in the
 * same document.
 */
import {
  devWarn,
  explicitWindowChoice,
  flattenFeatures,
  windowByDefault,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  shallowRef,
  toValue,
  watch,
} from "vue";

import type { UseDataTableShellOptions } from "../shell/shellContract";
import type { StaticTableFeature } from "./tableFeature";

let windowFeature: Promise<StaticTableFeature | undefined> | undefined;

/** The module did not load: every table of the document draws every row. */
const windowFailed = shallowRef(false);

/** The list of a host that composed no feature: one array, so it stays the same list. */
const NO_FEATURES: readonly never[] = [];

function loadWindowFeature(): Promise<StaticTableFeature | undefined> {
  windowFeature ??= import("./windowLoader")
    .then((mod) => mod.virtualize())
    .catch((error: unknown) => {
      windowFailed.value = true;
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
 * @returns The feature list, and whether the window is wanted while its
 *   module is neither loaded nor failed.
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
  // The loaded module is read first: while it is on the way the list is the
  // host's own, whatever the row count does.
  const features = computed(() => {
    const host = toValue(toValue(options).features) ?? NO_FEATURES;
    const feature = loaded.value;
    return feature !== undefined && needsLoad.value ? [...host, feature] : host;
  });
  const pending: ComputedRef<boolean> = computed(
    () =>
      typeof document !== "undefined" &&
      loaded.value === undefined &&
      !windowFailed.value &&
      needsLoad.value
  );
  return { features, pending };
}
