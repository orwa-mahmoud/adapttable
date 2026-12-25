import { createAdapterFindInTableFeature } from "@adapttable/react/adapter";

import { FindBar } from "./components/kitControls";
import { FindButton } from "./components/toolbarExtras";

/**
 * Find-as-you-type over the rendered rows, with Ant Design's own input and buttons.
 *
 * `button: true` also draws a Find control among the toolbar's view controls.
 *
 * @public
 */
export const findInTable = /* @__PURE__ */ createAdapterFindInTableFeature(
  FindBar,
  FindButton
);
