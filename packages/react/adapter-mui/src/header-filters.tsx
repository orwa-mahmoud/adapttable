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

import { FilterHeaderTrigger } from "./components/FilterHeaderTrigger";

const DRAWS = [
  /* @__PURE__ */ slotRender(FILTER_HEADER, (props) => (
    <FilterHeaderTrigger {...props} />
  )),
];

/**
 * Per-column header filter trigger, drawn with MUI's own funnel and form.
 *
 * @public
 */
export function headerFilters(
  options?: HeaderFilterOptions
): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}
