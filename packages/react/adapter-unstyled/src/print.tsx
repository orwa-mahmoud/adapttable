import {
  createAdapterFeature,
  slotRender,
  TOOLBAR_EXTRAS,
} from "@adapttable/react/adapter";
import { print as core } from "@adapttable/react/features";

import { PrintButton } from "./components/toolbarExtras";

/**
 * A print action, with the unstyled kit's own toolbar button.
 *
 * @public
 */
export const print = /* @__PURE__ */ createAdapterFeature(
  core,
  /* @__PURE__ */ slotRender(TOOLBAR_EXTRAS, (props) => (
    <PrintButton {...props} />
  ))
);
