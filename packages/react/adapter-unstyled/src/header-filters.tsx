import {
  extendFeature,
  FILTER_HEADER,
  type FilterHeaderControlProps,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  type HeaderFilterOptions,
  headerFilters as core,
} from "@adapttable/react/features";

import { useClassNames } from "./components/classNamesContext";
import { FilterHeaderTrigger } from "./components/kitControls";

function HeaderFilterSlot(props: Readonly<FilterHeaderControlProps<unknown>>) {
  const classNames = useClassNames();
  return <FilterHeaderTrigger {...props} classNames={classNames} />;
}

const DRAWS = [
  /* @__PURE__ */ slotRender(FILTER_HEADER, (props) => (
    <HeaderFilterSlot {...props} />
  )),
];

/**
 * Per-column header filter trigger, drawn with native controls funnel and form.
 *
 * @public
 */
export function headerFilters(
  options?: HeaderFilterOptions
): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}
