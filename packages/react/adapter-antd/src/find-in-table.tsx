import {
  extendFeature,
  FIND_BAR,
  findButtonRender,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import { findInTable as core } from "@adapttable/react/features";

import { FindBar } from "./components/kitControls";
import { FindButton } from "./components/toolbarExtras";

const BAR = /* @__PURE__ */ slotRender(FIND_BAR, (props) => (
  <FindBar {...props} />
));
const BUTTON = /* @__PURE__ */ findButtonRender(FindButton);

/**
 * Find-as-you-type over the rendered rows, with Ant Design's own input and buttons.
 *
 * `button: true` also draws a Find control among the toolbar's view controls.
 *
 * @public
 */
export function findInTable(
  options: { readonly button?: boolean } = {}
): StaticTableFeature {
  return extendFeature(core(), options.button === true ? [BAR, BUTTON] : [BAR]);
}
