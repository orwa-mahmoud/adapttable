/**
 * The ref of a panel that opens in MUI's `Popper`, which leaves the focus on
 * the button: the panel takes it as it mounts, so the next Tab reaches its
 * first control. The element takes `tabIndex={-1}`.
 *
 * @param panel - The mounted panel, or null as it goes.
 */
export function focusPanel(panel: HTMLElement | null): void {
  panel?.focus({ preventScroll: true });
}
