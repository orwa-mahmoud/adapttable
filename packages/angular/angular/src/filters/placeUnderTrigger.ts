import {
  afterRenderEffect,
  Directive,
  ElementRef,
  inject,
  input,
} from "@angular/core";

/**
 * Keep a fixed panel under the control that opened it: at the control's start
 * edge, inside the page, and no taller than what is left below. The panel goes
 * to the browser's top layer, where no pinned or sticky cell covers it.
 *
 * @param trigger - The control that opened the panel.
 * @param panel - The panel, positioned `fixed`.
 * @returns Stops following the page's scroll and size.
 */
function placeUnderTrigger(
  trigger: HTMLElement,
  panel: HTMLElement
): () => void {
  const place = (): void => {
    const origin = trigger.getBoundingClientRect();
    const width = panel.offsetWidth;
    const rtl = getComputedStyle(trigger).direction === "rtl";
    const left = rtl ? origin.right - width : origin.left;
    panel.style.left = `${String(Math.max(8, Math.min(left, document.documentElement.clientWidth - width - 8)))}px`;
    panel.style.top = `${String(origin.bottom + 4)}px`;
    panel.style.maxHeight = `${String(Math.max(80, window.innerHeight - origin.bottom - 12))}px`;
  };
  // Without the top layer the panel's own z-index keeps it above the table.
  if (typeof panel.showPopover === "function") {
    panel.setAttribute("popover", "manual");
    Object.assign(panel.style, { margin: "0", right: "auto", bottom: "auto" });
    panel.showPopover();
  }
  place();
  window.addEventListener("resize", place);
  window.addEventListener("scroll", place, true);
  return () => {
    window.removeEventListener("resize", place);
    window.removeEventListener("scroll", place, true);
  };
}

/**
 * Keeps a kit's native panel, positioned `fixed`, under the button that opened
 * it while the panel is drawn.
 *
 * @public
 */
@Directive({ selector: "[adaptUnderTrigger]" })
export class AdaptUnderTrigger {
  /** The button that opened the panel. */
  readonly adaptUnderTrigger = input.required<HTMLElement>();

  constructor() {
    const panel = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect((onCleanup) => {
      onCleanup(placeUnderTrigger(this.adaptUnderTrigger(), panel));
    });
  }
}
