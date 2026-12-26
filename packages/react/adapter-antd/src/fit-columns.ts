import {
  fitColumnsOver,
  NATIVE_PINS_LAYOUT_RENDER,
  type StaticTableFeature,
} from "@adapttable/react/adapter";

/** Size columns to their content. @public */
export function fitColumns(): StaticTableFeature {
  return fitColumnsOver(NATIVE_PINS_LAYOUT_RENDER);
}
