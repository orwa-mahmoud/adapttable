import type { StaticTableFeature, UseSavedViewsOptions } from "@adapttable/vue";
import {
  createKitSavedViewsPanel,
  type DataTableClassNames,
  extendFeature,
  SAVED_VIEWS_CONTROL,
  SavedViewsMenuChrome,
  type SavedViewsPanelChromeProps,
  slotRender,
} from "@adapttable/vue/adapter";
import { savedViews as bindingSavedViews } from "@adapttable/vue/features";
import { h, type MaybeRefOrGetter } from "vue";

import {
  quasarSavedViewsMenuSlots,
  quasarSavedViewsPanelSlots,
} from "./views/controls";

export interface SavedViewsPanelProps extends Omit<
  SavedViewsPanelChromeProps,
  "slots"
> {
  readonly classNames?: DataTableClassNames;
}
export const SavedViewsPanel =
  /* @__PURE__ */ createKitSavedViewsPanel<SavedViewsPanelProps>(
    quasarSavedViewsPanelSlots
  );
export function savedViews(
  options: MaybeRefOrGetter<UseSavedViewsOptions>
): StaticTableFeature {
  return extendFeature(bindingSavedViews(options), [
    slotRender(SAVED_VIEWS_CONTROL, (props) =>
      h(SavedViewsMenuChrome, { ...props, slots: quasarSavedViewsMenuSlots })
    ),
  ]);
}
export type {
  SavedView,
  SavedViewsStore,
  UseSavedViewsOptions,
} from "@adapttable/vue";
export type { DataTableClassNames } from "@adapttable/vue/adapter";
