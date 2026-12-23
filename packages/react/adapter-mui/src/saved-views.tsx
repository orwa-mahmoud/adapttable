import {
  extendFeature,
  SAVED_VIEWS,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  savedViews as core,
  type UseSavedViewsOptions,
} from "@adapttable/react/features";

import { SavedViewsMenu } from "./components/SavedViewsMenu";

const DRAWS = [
  /* @__PURE__ */ slotRender(SAVED_VIEWS, (props) => (
    <SavedViewsMenu {...props} />
  )),
];

/**
 * Named snapshots of the table's URL state, drawn with MUI's own menu.
 *
 * The menu calls `useSavedViews`; a table that never imports this entry
 * never carries that hook.
 *
 * @public
 */
export function savedViews(options: UseSavedViewsOptions): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}
