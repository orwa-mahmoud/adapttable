/**
 * The kit's tooltip: ngx-bootstrap's own, under one name the kit's
 * components share.
 */
import { Directive } from "@angular/core";
import { TooltipDirective } from "ngx-bootstrap/tooltip";

/**
 * Shows a hint beside its host on hover and focus. An empty hint shows
 * nothing.
 *
 * @internal
 */
@Directive({
  selector: "[adaptTooltip]",
  hostDirectives: [
    { directive: TooltipDirective, inputs: ["tooltip: adaptTooltip"] },
  ],
})
export class AdaptTooltip {}
