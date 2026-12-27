import type { PrintOptions } from "@adapttable/react";
import {
  extendFeature,
  slotRender,
  type StaticTableFeature,
  TOOLBAR_EXTRAS,
} from "@adapttable/react/adapter";
import { print as core } from "@adapttable/react/features";

import { PrintButton } from "./components/toolbarExtras";

const DRAWS = [
  /* @__PURE__ */ slotRender(TOOLBAR_EXTRAS, (props) => (
    <PrintButton {...props} />
  )),
];

/**
 * A print action, with the unstyled kit's own toolbar button.
 *
 * @public
 */
export function print(
  onPrint: () => void,
  options: PrintOptions = {}
): StaticTableFeature {
  return extendFeature(core(onPrint, options), DRAWS);
}
