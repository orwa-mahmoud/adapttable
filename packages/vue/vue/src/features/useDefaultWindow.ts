/**
 * Load the row window on demand when the measured count says to.
 *
 * The virtualize module stays out of a plain table's first load. A host
 * that already composed `virtualize` keeps that feature. While the module
 * loads, the body draws no rows, so the first paint does not mount every one.
 */
import {
  explicitWindowChoice,
  flattenFeatures,
  resolvePaginationMode,
  windowByDefault,
} from "@adapttable/core/binding";
import {
  computed,
  type MaybeRefOrGetter,
  shallowRef,
  toValue,
  watch,
} from "vue";

import type { TableBodyProjector } from "../layout/modelChannels";
import type { UseDataTableShellOptions } from "../shell/shellContract";
import { useViewportMobile } from "../source/sourceLifecycle";
import type { StaticTableFeature } from "./tableFeature";

const heldBody: TableBodyProjector<unknown> = (input) => ({
  desktop: { ...input.desktop, rows: [], bodySlots: [] },
  mobile: { ...input.mobile, rows: [], bodySlots: [] },
});

const HELD_WINDOW: StaticTableFeature = {
  id: "virtualize",
  apply: () => ({ virtualize: true, bodyModel: heldBody }),
};

let windowFeature: Promise<StaticTableFeature> | undefined;

function loadWindowFeature(): Promise<StaticTableFeature> {
  windowFeature ??= import("../specialized/virtualize").then((mod) =>
    mod.virtualize()
  );
  return windowFeature;
}

/**
 * The host's features, plus the window feature when this table should window
 * and the host did not compose one.
 */
export function useDefaultWindowFeatures<TRow>(
  options: MaybeRefOrGetter<UseDataTableShellOptions<TRow>>
) {
  const mobile = useViewportMobile(() => toValue(options));
  const loaded = shallowRef<StaticTableFeature | undefined>();
  const needsLoad = computed(() => {
    const current = toValue(options);
    const host = toValue(current.features);
    const flat = host ? flattenFeatures(host) : undefined;
    const layout =
      current.forceMobile === true || mobile.value ? "mobile" : "desktop";
    const mode = resolvePaginationMode(
      toValue(current.paginationMode) ?? "auto",
      layout === "mobile"
    );
    const rowCount =
      toValue(current.data)?.length ??
      toValue(current.source)?.rows.length ??
      0;
    const wanted = windowByDefault({
      binding: "vue",
      layout,
      rowCount,
      explicit: explicitWindowChoice(undefined, flat),
      paged: mode === "paged",
    });
    const already =
      flat?.some((feature) => feature.id === "virtualize") === true;
    return wanted && !already;
  });
  watch(
    needsLoad,
    (load) => {
      if (!load) return;
      void loadWindowFeature().then((feature) => {
        loaded.value = feature;
      });
    },
    { immediate: true }
  );
  return computed(() => {
    const host = toValue(toValue(options).features);
    if (!needsLoad.value) return host;
    const added = (loaded.value ?? HELD_WINDOW) as NonNullable<
      typeof host
    >[number];
    return [...(host ?? []), added];
  });
}
