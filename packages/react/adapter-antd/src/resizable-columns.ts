import {
  NATIVE_PINS_LAYOUT_RENDER,
  resizableColumnsOver,
  type StaticTableFeature,
} from "@adapttable/react/adapter";

/** Let columns be resized by dragging their edge. @public */
export function resizableColumns(): StaticTableFeature {
  return resizableColumnsOver(NATIVE_PINS_LAYOUT_RENDER);
}
