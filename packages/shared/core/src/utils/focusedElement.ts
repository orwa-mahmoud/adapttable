/**
 * What has the keyboard, wherever a table is mounted. A page names only the
 * host of a shadow root, so a table inside one is asked there.
 */

/**
 * The element that has the focus, inside shadow roots too.
 *
 * @param page - The document to ask; the page's own by default.
 * @returns The focused element, the body when nothing is, or `null`, as on a
 *   server.
 *
 * @internal
 */
export function focusedElement(
  page: Document | undefined = globalThis.document
): Element | null {
  let focused = page?.activeElement ?? null;
  while (focused?.shadowRoot?.activeElement)
    focused = focused.shadowRoot.activeElement;
  return focused;
}

/**
 * The focused element, when it is one that can be given the focus back.
 *
 * @param page - The document to ask; the page's own by default.
 * @returns The element, or `null`.
 *
 * @internal
 */
export function focusedControl(page?: Document): HTMLElement | null {
  const focused = focusedElement(page);
  return focused instanceof HTMLElement ? focused : null;
}
