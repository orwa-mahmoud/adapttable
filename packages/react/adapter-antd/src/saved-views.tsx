import {
  createAdapterFeature,
  SAVED_VIEWS,
  slotRender,
} from "@adapttable/react/adapter";
import { savedViews as core } from "@adapttable/react/features";

import { SavedViewsMenu } from "./components/SavedViewsMenu";

/**
 * Named snapshots of the table's URL state, drawn with Ant Design's own menu.
 *
 * The menu calls `useSavedViews`; a table that never imports this entry
 * never carries that hook.
 *
 * @public
 */
export const savedViews = /* @__PURE__ */ createAdapterFeature(
  core,
  /* @__PURE__ */ slotRender(SAVED_VIEWS, (props) => (
    <SavedViewsMenu {...props} />
  ))
);
