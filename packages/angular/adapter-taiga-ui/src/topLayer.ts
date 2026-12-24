import { afterNextRender, Directive, ElementRef, inject } from "@angular/core";

/**
 * Lifts a fixed surface of the table to the browser's top layer, above Taiga's
 * popups and the assistant's window, which are drawn after the table. Its own
 * style places it, margins and all four edges included: a browser centres what
 * it lifts. Without the top layer the surface keeps its place in the table.
 *
 * @internal
 */
@Directive({ selector: "[adaptTopLayer]" })
export class AdaptTopLayer {
  constructor() {
    const surface = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (typeof surface.showPopover !== "function") return;
      surface.setAttribute("popover", "manual");
      surface.showPopover();
    });
  }
}
