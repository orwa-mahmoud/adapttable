import type { StaticTableFeature, UseSavedViewsOptions } from "@adapttable/vue";
import {
  createKitSavedViewsPanel,
  extendFeature,
  SAVED_VIEWS_CONTROL,
  SavedViewsMenuChrome,
  type SavedViewsPanelChromeProps,
  slotRender,
} from "@adapttable/vue/adapter";
import { savedViews as bindingSavedViews } from "@adapttable/vue/features";
import { h, type MaybeRefOrGetter } from "vue";

import type { DataTableClassNames } from "./types";
import {
  bvnSavedViewsMenuSlots,
  bvnSavedViewsPanelSlots,
} from "./views/bvnSavedViewsControls";

export type { DataTableClassNames } from "./types";
export type {
  SavedView,
  SavedViewsStore,
  UseSavedViewsOptions,
} from "@adapttable/vue";
export interface SavedViewsPanelProps extends Omit<
  SavedViewsPanelChromeProps,
  "slots"
> {
  readonly classNames?: DataTableClassNames;
}

/** BootstrapVue Next management surface over the binding's rename and ordering model. */
export const SavedViewsPanel =
  /* @__PURE__ */ createKitSavedViewsPanel<SavedViewsPanelProps>(
    bvnSavedViewsPanelSlots
  );

/** The table creates the saved-view model once; this fill only renders it. */
export function savedViews(
  options: MaybeRefOrGetter<UseSavedViewsOptions>
): StaticTableFeature {
  return extendFeature(bindingSavedViews(options), [
    slotRender(SAVED_VIEWS_CONTROL, (props) =>
      h(SavedViewsMenuChrome, { ...props, slots: bvnSavedViewsMenuSlots })
    ),
  ]);
}
