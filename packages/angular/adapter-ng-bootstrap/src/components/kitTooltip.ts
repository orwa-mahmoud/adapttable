/**
 * The kit's tooltip: ng-bootstrap's own, under one name the kit's
 * components share.
 */
import { Directive, inject } from "@angular/core";
import { NgbTooltip } from "@ng-bootstrap/ng-bootstrap/tooltip";

import { bootstrapPopperOptions } from "./bootstrapPositioning";

/**
 * Shows a hint beside its host on hover and focus. An empty hint shows
 * nothing.
 *
 * @internal
 */
@Directive({
  selector: "[adaptTooltip]",
  hostDirectives: [
    { directive: NgbTooltip, inputs: ["ngbTooltip: adaptTooltip"] },
  ],
})
export class AdaptTooltip {
  constructor() {
    // The same placement the kit's menus use, so a hint is not cut off by a
    // scrolling ancestor.
    inject(NgbTooltip, { self: true }).popperOptions = bootstrapPopperOptions;
  }
}
