import {
  extendFeature,
  FILL_HANDLE,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  cellNavigation as core,
  type CellNavigationOptions,
} from "@adapttable/react/features";

import { FillHandle } from "./components/FillHandle";

const DRAWS = [
  /* @__PURE__ */ slotRender(FILL_HANDLE, (props) => <FillHandle {...props} />),
];

/**
 * Keyboard grid plus the fill handle, drawn with Ant Design's own control.
 *
 * @public
 */
export function cellNavigation(
  options: CellNavigationOptions = {}
): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}

export type { CellNavigationOptions } from "@adapttable/react/features";
