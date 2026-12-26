import {
  extendFeature,
  slotRender,
  type StaticTableFeature,
  TOOLBAR_EXTRAS,
} from "@adapttable/react/adapter";
import { densityChooser as core } from "@adapttable/react/features";

import { DensityButton } from "./components/toolbarExtras";

const DRAWS = [
  /* @__PURE__ */ slotRender(TOOLBAR_EXTRAS, (props) => (
    <DensityButton {...props} />
  )),
];

/**
 * Switch row density, with the unstyled kit's own toolbar control.
 *
 * @public
 */
export function densityChooser(): StaticTableFeature {
  return extendFeature(core(), DRAWS);
}
