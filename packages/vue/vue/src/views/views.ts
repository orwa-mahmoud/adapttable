/**
 * View modes — `views()` on `@adapttable/vue/features`.
 *
 * The feature's mount keeps the mode and the active row in the URL beside the
 * table's own state and publishes them with the modes and the host's body;
 * the shell reads the mode only to draw `cards` as the mobile layout. A table
 * that never imports this never reaches it.
 */
import {
  activeRowSlice,
  activeViewMode,
  defaultViewMode,
  resolveViewModes,
  VIEW_MODE_LABELS,
  viewModeSlice,
  VIEWS_FEATURE,
  type ViewsOptions,
} from "@adapttable/core/binding";
import type {
  FeatureMountContext,
  NoCall,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import { computed, toValue, watchEffect } from "vue";

import { useUrlSlice } from "../url/useUrlSlice";
import { type CustomLayoutRender, viewsModelKey } from "./contracts";
import { useCustomLayout } from "./customLayout";

interface ViewsTableFeature<TRow> extends TableFeature<TRow> {
  readonly viewOptions: ViewsOptions<CustomLayoutRender<TRow>>;
}

const NO_CONFIG = {};

function useViewsMount<TRow>(context: FeatureMountContext<TRow>): void {
  const options = computed(
    () => (context.feature() as ViewsTableFeature<TRow>).viewOptions
  );
  const modes = computed(() =>
    resolveViewModes(options.value, context.table.labels.value)
  );
  const fallback = computed(() => defaultViewMode(options.value));
  const url = () => ({
    urlAdapter: context.urlAdapter,
    urlSync: true,
    serverSearch: () =>
      toValue(context.options.value.urlAdapter)?.getSearch() ?? "",
    urlKey: context.options.value.urlKey,
  });
  const requested = useUrlSlice(
    url,
    viewModeSlice,
    () => ({ defaultMode: fallback.value }),
    context.active
  );
  const active = useUrlSlice(url, activeRowSlice, NO_CONFIG, context.active);
  context.registerViewStateFlush(requested.flush);
  context.registerViewStateFlush(active.flush);
  const mode = computed(
    () => activeViewMode(modes.value, requested.value.value, fallback.value).key
  );
  const hostMode = computed(
    () => modes.value.find((candidate) => candidate.key === mode.value)?.host
  );
  const activeRowId = computed(() => active.value.value);
  const body = useCustomLayout<TRow>({
    context,
    mode: hostMode,
    activeRowId,
    setActiveRow: active.set,
  });
  watchEffect(
    () => {
      const contribution = {
        modes: modes.value.map(({ key, label }) => ({ key, label })),
        mode: mode.value,
        setMode: requested.set,
        activeRowId: activeRowId.value,
        setActiveRow: active.set,
      };
      context.state.set(viewsModelKey(), {
        ...contribution,
        contribution,
        body: hostMode.value === undefined ? undefined : body,
      });
    },
    { flush: "sync" }
  );
}

/** The row is the table's own when the feature is written inside it. @public */
export function views<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Switch the table between view modes: the built-in `table` and `cards`, and
 * layouts the host draws in place of the body with a render function. The
 * mode and the active row live in the URL and in saved views.
 *
 * @param options - The host's modes and the default mode.
 * @returns The feature, ready for the table's `features`.
 * @throws When a host mode takes `table` or `cards`, a key repeats, or the
 *   default names no mode.
 *
 * @public
 */
export function views<TRow>(
  options?: ViewsOptions<CustomLayoutRender<TRow>>
): TableFeature<TRow>;
export function views<TRow>(
  options: ViewsOptions<CustomLayoutRender<TRow>> = {}
): TableFeature<TRow> {
  // Fail at the call, where the mistake is, not on first render.
  resolveViewModes(options, VIEW_MODE_LABELS);
  const feature: ViewsTableFeature<TRow> = {
    id: VIEWS_FEATURE.id,
    labels: VIEWS_FEATURE.labels,
    viewOptions: options,
    mount: useViewsMount,
  };
  return feature;
}
