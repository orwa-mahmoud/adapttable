import { placeBeside, scheduleTick } from "@adapttable/vue/adapter";
import { watchPostEffect } from "vue";

/**
 * Headless UI's panels carry no positioning. This keeps one beside its
 * anchor, flipped above when there is no room below, and inside the viewport.
 */
export function placeOverlay(
  panel: HTMLElement,
  anchor: HTMLElement,
  dir: "ltr" | "rtl",
  align: "start" | "end" = "end"
): void {
  // A select's list is at least as wide as its button.
  if (panel.getAttribute("role") === "listbox")
    panel.style.minInlineSize = `${anchor.getBoundingClientRect().width}px`;
  panel.style.position = "fixed";
  panel.style.inset = "auto";
  // A list's own margin would push it past the room measured here.
  panel.style.margin = "0";
  placeBeside(panel, anchor, dir, { align, enough: 240 });
}

/** Keep `panel` placed against `anchor` while both are mounted. */
export function usePlacement(
  panel: () => HTMLElement | null,
  anchor: () => HTMLElement | null,
  dir: () => "ltr" | "rtl",
  align: "start" | "end" = "end"
): void {
  watchPostEffect(() => {
    const element = panel();
    const target = anchor();
    if (element && target) placeOverlay(element, target, dir(), align);
  });
}

/** A Headless UI component's element: `el`/`$el` for its own, or a plain node. */
export function elementOf(value: unknown): HTMLElement | null {
  if (typeof HTMLElement === "undefined") return null;
  if (value instanceof HTMLElement) return value;
  if (value && typeof value === "object" && "$el" in value) {
    const element: unknown = value.$el;
    return element instanceof HTMLElement ? element : null;
  }
  return null;
}

export type DismissReason = "escape" | "outside";

/** The nested overlays a popover's own controls open, which count as inside it. */
const NESTED = '[role="listbox"],[role="menu"],[role="dialog"]';

/**
 * Dismissal for an overlay whose open state the host owns. Headless UI's
 * Popover opens and closes itself, so a controlled panel gets its Escape,
 * outside-press and focus-leaves handling here, in one place.
 */
export function useDismissLayer(options: {
  readonly open: () => boolean;
  readonly panel: () => HTMLElement | null;
  readonly anchor: () => HTMLElement | null;
  readonly onDismiss: (reason: DismissReason) => void;
}): void {
  watchPostEffect((onCleanup) => {
    const panel = options.panel();
    if (!options.open() || !panel) return;
    const document = panel.ownerDocument;
    const inside = (target: EventTarget | null) =>
      target instanceof Node &&
      (panel.contains(target) ||
        options.anchor()?.contains(target) === true ||
        (target instanceof Element && target.closest(NESTED) !== null));
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      options.onDismiss("escape");
    };
    const pointerdown = (event: Event) => {
      if (!inside(event.target)) options.onDismiss("outside");
    };
    const focusin = (event: FocusEvent) => {
      if (event.target instanceof Node && !inside(event.target))
        options.onDismiss("outside");
    };
    document.addEventListener("keydown", keydown);
    document.addEventListener("pointerdown", pointerdown, true);
    document.addEventListener("focusin", focusin);
    onCleanup(() => {
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("pointerdown", pointerdown, true);
      document.removeEventListener("focusin", focusin);
    });
  });
}

/**
 * Headless UI moves focus into a list in the tick after it opens, but a list
 * drawn in a portal is not mounted by then. Once it is, focus the preferred
 * choice (or the first enabled one) so the keyboard works and one is active.
 */
export function focusChoice(
  root: HTMLElement,
  choice: string,
  preferred?: string
) {
  const focused = document.activeElement;
  if (!root.isConnected || (focused !== root && root.contains(focused))) return;
  const choices = [...root.querySelectorAll<HTMLElement>(choice)];
  const target =
    (preferred ? choices.find((item) => item.matches(preferred)) : undefined) ??
    choices[0] ??
    root;
  target.focus({ preventScroll: true });
}

/**
 * Headless UI keeps a list's open state inside the list, so closing one from
 * outside is an Escape sent to it. Focus stays where the user put it, unless
 * it was inside the list or on its trigger, where Headless UI returns it.
 */
export function closeList(
  list: HTMLElement | null,
  trigger: HTMLElement | null
): void {
  if (!list) return;
  const previous = document.activeElement;
  list.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    })
  );
  scheduleTick(() => {
    if (
      previous instanceof HTMLElement &&
      previous.isConnected &&
      previous !== document.body &&
      !list.contains(previous) &&
      previous !== trigger
    )
      previous.focus({ preventScroll: true });
  });
}
