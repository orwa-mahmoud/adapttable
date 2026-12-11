/**
 * Print — `@adapttable/angular-unstyled/print`.
 *
 * @packageDocumentation
 */
import type { PrintOptions } from "@adapttable/angular";
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { slotRender } from "@adapttable/angular/adapter";
import { TOOLBAR_EXTRAS } from "@adapttable/angular/adapter";
import { print as bindingPrint } from "@adapttable/angular/features";
import { AdaptPrintButton } from "@adapttable/angular-unstyled";

/**
 * A print action, with this kit's toolbar button when `printButton` is set.
 *
 * @param onPrint - Runs the print.
 * @param options - `button: true` draws a toolbar button for it. Off by
 *   default, so the action stays a command-palette entry until a host asks.
 * @returns The feature.
 *
 * @public
 */
export function print(
  onPrint: () => void,
  options: PrintOptions = {}
): AdaptTableFeature {
  return extendFeature(bindingPrint(onPrint, options), [
    slotRender(TOOLBAR_EXTRAS, () => AdaptPrintButton, { orderAs: "print" }),
  ]);
}
