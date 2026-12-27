import { focusedElement, nextCommandIndex } from "@adapttable/core/binding";
import { afterNextRender, Directive, ElementRef, inject } from "@angular/core";

const CONTROLS =
  'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

/**
 * Focus the element, or its first control, unless focus is already inside.
 * `false` when the control took no focus, as one that is not drawn yet.
 */
function focusInside(panel: HTMLElement): boolean {
  const page = panel.ownerDocument;
  if (panel.contains(focusedElement(page))) return true;
  const target = panel.matches(CONTROLS)
    ? panel
    : panel.querySelector<HTMLElement>(CONTROLS);
  // The panel may not be in place yet, and the page must not jump to it.
  target?.focus({ preventScroll: true });
  return !target || focusedElement(page) === target;
}

/** How many frames a library may take to place a panel before it shows it. */
const FRAMES_TO_SHOW = 30;

/**
 * Focus the panel once it shows. A library may draw it hidden until it is
 * placed, and the browser gives a hidden control no focus.
 */
function focusWhenShown(
  panel: HTMLElement,
  opener: Element | null,
  frames = FRAMES_TO_SHOW
): void {
  const page = panel.ownerDocument;
  // The panel closed, or the reader went elsewhere.
  if (!panel.isConnected || focusedElement(page) !== opener) return;
  const view = page.defaultView;
  if (!view || frames === 0 || focusInside(panel)) return;
  view.requestAnimationFrame(() => {
    focusWhenShown(panel, opener, frames - 1);
  });
}

/**
 * A panel that takes the focus when it is drawn: its first control, or the
 * element itself when that is one. For a panel a kit draws away from its
 * button, which Tab would reach only after the rest of the page.
 *
 * @public
 */
@Directive({ selector: "[adaptPanelFocus]" })
export class AdaptPanelFocus {
  constructor() {
    const panel = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      focusWhenShown(panel, focusedElement(panel.ownerDocument));
    });
  }
}

const WALKING_KEYS: ReadonlySet<string> = new Set([
  "ArrowDown",
  "ArrowUp",
  "Home",
  "End",
]);

/**
 * The keys of a menu: the arrows walk its enabled entries round and round, and
 * Home and End reach the first and the last.
 *
 * @public
 */
@Directive({
  selector: "[adaptMenuKeys]",
  exportAs: "adaptMenuKeys",
  host: { "(keydown)": "walk($event)" },
})
export class AdaptMenuKeys {
  private readonly menu =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Focus the first entry, for a menu that stays drawn while it is closed. */
  focusFirst(): void {
    focusWhenShown(this.menu, focusedElement(this.menu.ownerDocument));
  }

  protected walk(event: KeyboardEvent): void {
    if (!WALKING_KEYS.has(event.key)) return;
    // Also with every entry blocked, or the page behind the menu scrolls.
    event.preventDefault();
    event.stopPropagation();
    const entries = [
      ...this.menu.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not(:disabled)'
      ),
    ];
    const at = entries.indexOf(
      focusedElement(this.menu.ownerDocument) as HTMLElement
    );
    // From the menu itself, ArrowUp goes to the last entry.
    const from = at < 0 && event.key === "ArrowUp" ? 0 : at;
    const next = nextCommandIndex(event.key, from, entries.length);
    if (next !== undefined) entries[next]?.focus();
  }
}
