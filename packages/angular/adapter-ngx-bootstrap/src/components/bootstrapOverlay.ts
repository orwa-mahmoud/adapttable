import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  signal,
} from "@angular/core";
import { BsDropdownToggleDirective } from "ngx-bootstrap/dropdown";

/**
 * A dropdown button that opens a dialog. The library's own toggle announces a
 * menu, and a host's binding wins over the one of its host directive.
 */
@Directive({
  selector: "button[adaptDialogToggle]",
  hostDirectives: [BsDropdownToggleDirective],
  host: { "[attr.aria-haspopup]": "'dialog'" },
})
export class AdaptDialogToggle {}

let nextOverlayId = 0;

/**
 * Portal native dropdowns past scrolling cells, retaining the kit's theme
 * boundary. They stay inside the table's root, the part of the page a browser
 * shows while the table is fullscreen.
 */
export function injectBootstrapOverlayContainer() {
  const host = inject<ElementRef<HTMLElement>>(ElementRef);
  const container = signal<string | undefined>(undefined);
  let element: HTMLElement | undefined;
  afterNextRender(() => {
    const boundary =
      host.nativeElement.closest('.modal, [data-adapttable-part="root"]') ??
      host.nativeElement.closest(".adapttable-ngx-bootstrap");
    if (!boundary) return;
    element = host.nativeElement.ownerDocument.createElement("div");
    const id = `adapt-ngx-bootstrap-overlay-${nextOverlayId++}`;
    element.dataset.ngxBootstrapOverlay = id;
    boundary.append(element);
    container.set(`[data-ngx-bootstrap-overlay="${id}"]`);
  });
  inject(DestroyRef).onDestroy(() => element?.remove());
  return container.asReadonly();
}
