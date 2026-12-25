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
  elementSavedViewsMenuSlots,
  elementSavedViewsPanelSlots,
} from "./views/elementSavedViewsControls";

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

/** Element Plus management surface over the binding's rename and ordering model. */
export const SavedViewsPanel =
  /* @__PURE__ */ createKitSavedViewsPanel<SavedViewsPanelProps>(
    elementSavedViewsPanelSlots
  );

/** The table creates the saved-view model once; this fill only renders it. */
export function savedViews(
  options: MaybeRefOrGetter<UseSavedViewsOptions>
): StaticTableFeature {
  return extendFeature(bindingSavedViews(options), [
    slotRender(SAVED_VIEWS_CONTROL, (props) =>
      h(SavedViewsMenuChrome, { ...props, slots: elementSavedViewsMenuSlots })
    ),
  ]);
}
