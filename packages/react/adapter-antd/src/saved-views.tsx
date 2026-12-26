import {
  extendFeature,
  NATIVE_PINS_LAYOUT_RENDER,
  SAVED_VIEWS,
  savedViewsOver,
  type SavedViewsSlotProps,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import type { UseSavedViewsOptions } from "@adapttable/react/features";

import { SavedViewsMenu } from "./components/SavedViewsMenu";

function SavedViewsSlot(props: Readonly<SavedViewsSlotProps>) {
  return <SavedViewsMenu {...props} />;
}

const DRAWS = [
  /* @__PURE__ */ slotRender(SAVED_VIEWS, (props) => (
    <SavedViewsSlot {...props} />
  )),
];

/**
 * Named snapshots of the table's URL state, drawn with Ant Design's own menu.
 *
 * The menu calls `useSavedViews`; a table that never imports this entry
 * never carries that hook.
 *
 * @public
 */
export function savedViews(options: UseSavedViewsOptions): StaticTableFeature {
  return extendFeature(
    savedViewsOver(NATIVE_PINS_LAYOUT_RENDER, options),
    DRAWS
  );
}
