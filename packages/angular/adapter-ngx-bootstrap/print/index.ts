// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Print — `@adapttable/ngx-bootstrap/print`.
 *
 * @packageDocumentation
 */
import {
  type AdaptTableFeature,
  extendFeature,
  type PrintOptions,
} from "@adapttable/angular";
import { slotRender, TOOLBAR_EXTRAS } from "@adapttable/angular/adapter";
import { print as bindingPrint } from "@adapttable/angular/features";
import { AdaptPrintButton } from "@adapttable/ngx-bootstrap";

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
