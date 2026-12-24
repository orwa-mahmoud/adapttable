import { focusMenuOnOpen, menuListKey } from "@adapttable/vue/adapter";

export {
  focusFirstMenuItem as focusFirstItem,
  menuHost,
} from "@adapttable/vue/adapter";

/**
 * The menu keys Ant Design Vue leaves out. Its menu answers Enter itself, so
 * Space alone is added as an activating key. Returns whether the key was
 * handled.
 */
export function handleMenuKey(event: KeyboardEvent): boolean {
  return menuListKey(event);
}

/**
 * Runs `focus` now when the list is drawn, or as soon as it is. Ant Design
 * Vue mounts a dropdown hidden while it works out where it goes, and a hidden
 * element cannot take focus.
 */
function onceDrawn(host: HTMLElement, focus: () => void): void {
  const popup = host.closest<HTMLElement>(".ant-dropdown");
  if (popup?.style.display !== "none") {
    focus();
    return;
  }
  const drawn = new ResizeObserver(() => {
    if (host.isConnected && popup.style.display === "none") return;
    drawn.disconnect();
    focus();
  });
  drawn.observe(host);
}

/** Moves focus into a dropdown's menu once, when its list is first drawn. */
export function focusOnOpen(
  schedule: (run: () => void) => void,
  isCurrent?: () => boolean
): (instance: unknown) => void {
  return focusMenuOnOpen(schedule, isCurrent, onceDrawn);
}
