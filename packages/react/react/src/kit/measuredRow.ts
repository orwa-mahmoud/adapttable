/** A row the window measures that is not a data row: a group's, or an extra. */
import type { KitDesktopRowProps } from "./desktopTable";

/** Where a window measures a row: its callback, and the row's place. */
export interface MeasuredRow {
  readonly measure: (element: Element | null) => void;
  readonly index: number;
}

/** The row's measuring, when a window counts it. */
export function measuredAt(
  measure: ((element: Element | null) => void) | undefined,
  index: number | undefined
): MeasuredRow | undefined {
  return measure && index !== undefined ? { measure, index } : undefined;
}

/** What the kit's row carries for it. */
export function measuredRowProps(
  measured: MeasuredRow | undefined
): Pick<KitDesktopRowProps, "elementRef"> & { readonly "data-index"?: string } {
  return measured
    ? { elementRef: measured.measure, "data-index": String(measured.index) }
    : {};
}
