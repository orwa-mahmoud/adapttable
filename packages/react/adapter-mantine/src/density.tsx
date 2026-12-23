import {
  extendFeature,
  slotRender,
  type StaticTableFeature,
  TOOLBAR_EXTRAS,
} from "@adapttable/react/adapter";
import { densityChooser as core } from "@adapttable/react/features";
import type { MantineSpacing } from "@mantine/core";

import { DensityButton } from "./components/toolbarExtras";

const DRAWS = [
  /* @__PURE__ */ slotRender(TOOLBAR_EXTRAS, (props) => (
    <DensityButton {...props} />
  )),
];

/**
 * Switch row density, with Mantine's own toolbar control.
 *
 * @public
 */
export function densityChooser(): StaticTableFeature {
  return extendFeature(core(), DRAWS);
}

/** Row density — independent of column pinning.
 *
 * @public
 */
export type Density = "comfortable" | "compact";

/**
 * Mantine `<Table>` spacing props for a given density.
 *
 * @public
 */
export interface DensitySpacing {
  /** Cell padding along the block axis for this density. */
  verticalSpacing: MantineSpacing;
  /** Cell padding along the inline axis for this density. */
  horizontalSpacing: MantineSpacing;
}

/**
 * Maps each {@link Density} to the Mantine `<Table>` spacing props.
 * `comfortable` keeps the original `sm`/`md` rhythm; `compact` tightens
 * rows with a 4px vertical gap and `sm` horizontal padding.
 *
 * @public
 */
export const DENSITY_SPACING: Record<Density, DensitySpacing> = {
  comfortable: { verticalSpacing: "sm", horizontalSpacing: "md" },
  compact: { verticalSpacing: 4, horizontalSpacing: "sm" },
};
