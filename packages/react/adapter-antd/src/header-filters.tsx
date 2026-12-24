import {
  extendFeature,
  FILTER_HEADER,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  type HeaderFilterOptions,
  headerFilters as core,
} from "@adapttable/react/features";

import { FilterHeaderTrigger } from "./components/kitControls";
import { LoadingRows } from "./components/LoadingRows";
import { LOADING_ROWS } from "./components/SkeletonTable";

const DRAWS = [
  /* @__PURE__ */ slotRender(FILTER_HEADER, (props) => (
    <FilterHeaderTrigger {...props} />
  )),
  /* @__PURE__ */ slotRender(LOADING_ROWS, (props) => (
    <LoadingRows {...props} />
  )),
];

/**
 * Per-column header filter trigger, drawn with Ant Design's own funnel and form.
 *
 * @public
 */
export function headerFilters(
  options?: HeaderFilterOptions
): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}
