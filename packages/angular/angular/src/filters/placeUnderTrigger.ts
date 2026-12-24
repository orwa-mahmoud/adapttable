import { afterRenderEffect, type ElementRef, type Signal } from "@angular/core";

/**
 * Keep a fixed panel under the control that opened it: at the control's start
 * edge, inside the page, and no taller than what is left below.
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
  place();
  window.addEventListener("resize", place);
  window.addEventListener("scroll", place, true);
  return () => {
    window.removeEventListener("resize", place);
    window.removeEventListener("scroll", place, true);
  };
}

/**
 * Keep a kit's native panel under its button while it is open.
 *
 * @param open - Whether the panel is open.
 * @param trigger - The button.
 * @param panel - The panel, positioned `fixed`.
 *
 * @public
 */
export function injectPanelUnderTrigger(
  open: Signal<boolean>,
  trigger: Signal<ElementRef<HTMLElement> | undefined>,
  panel: Signal<ElementRef<HTMLElement> | undefined>
): void {
  afterRenderEffect((onCleanup) => {
    if (!open()) return;
    const button = trigger()?.nativeElement;
    const drawn = panel()?.nativeElement;
    if (button && drawn) onCleanup(placeUnderTrigger(button, drawn));
  });
}
