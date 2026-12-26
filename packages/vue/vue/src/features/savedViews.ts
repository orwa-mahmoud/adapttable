import { coreSavedViews } from "@adapttable/core/binding";
import type { FeatureMountContext, StaticTableFeature } from "@adapttable/vue";
import { type MaybeRefOrGetter, onScopeDispose, toValue } from "vue";

import { layoutFeature } from "../columns/columnLayoutModel";
import type { TableParts } from "../shell/tableParts";
import { createUrlViewStores } from "../url/movableViewStores";
import { useSavedViews, type UseSavedViewsOptions } from "../url/useSavedViews";
import {
  SAVED_VIEWS_CONTROL,
  SAVED_VIEWS_MODEL,
} from "../viewControls/contracts";
import { toolbarEntry } from "./toolbarEntries";

function useSavedViewsMount<TRow>(context: FeatureMountContext<TRow>): void {
  let live = true;
  onScopeDispose(() => {
    live = false;
  });
  const state = useSavedViews(() => {
    const options = toValue(
      context.options.value.savedViews as MaybeRefOrGetter<UseSavedViewsOptions>
    );
    return {
      urlAdapter: context.urlAdapter.value,
      urlSync: true,
      urlKey: toValue(context.options.value.urlKey),
      ...options,
      flushViewState: () => {
        context.flushViewState();
        if (live && context.active.value) options.flushViewState?.();
      },
    };
  }, context.active);
  context.state.set(SAVED_VIEWS_MODEL, state);
}
/** Named URL captures; the model is owned once by the table, never by a kit. */
export function savedViews(
  options: MaybeRefOrGetter<UseSavedViewsOptions>
): StaticTableFeature {
  const base = layoutFeature(coreSavedViews(options));
  return {
    ...base,
    // A view is captured from a query string: the address with `urlState()`,
    // the table's own memory without it.
    apply: (input) => ({
      ...base.apply?.(input),
      ...({ viewStores: createUrlViewStores } satisfies TableParts),
    }),
    mount: useSavedViewsMount,
    renders: [
      toolbarEntry((entry) => {
        const state = entry.read(SAVED_VIEWS_MODEL);
        return state
          ? entry.draw(SAVED_VIEWS_CONTROL, {
              ...entry.presentation,
              savedViews: state,
            })
          : null;
      }),
    ],
    requiredSlots: [SAVED_VIEWS_CONTROL],
  };
}
