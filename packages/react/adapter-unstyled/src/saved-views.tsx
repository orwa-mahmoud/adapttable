import {
  createAdapterFeature,
  SAVED_VIEWS,
  type SavedViewsSlotProps,
  slotRender,
} from "@adapttable/react/adapter";
import { savedViews as core } from "@adapttable/react/features";

import { useClassNames } from "./components/classNamesContext";
import { SavedViewsMenu } from "./components/SavedViewsMenu";

function SavedViewsSlot(props: Readonly<SavedViewsSlotProps>) {
  const classNames = useClassNames();
  return <SavedViewsMenu {...props} classNames={classNames} />;
}

/**
 * Named snapshots of the table's URL state, drawn with native controls menu.
 *
 * The menu calls `useSavedViews`; a table that never imports this entry
 * never carries that hook.
 *
 * @public
 */
export const savedViews = /* @__PURE__ */ createAdapterFeature(
  core,
  /* @__PURE__ */ slotRender(SAVED_VIEWS, (props) => (
    <SavedViewsSlot {...props} />
  ))
);
