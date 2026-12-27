/**
 * What holds the focus. The document names the host of a shadow root; this is
 * the element inside it.
 *
 * @returns The element, or `null` where nothing does or there is no page.
 */
export function focusedElement(): Element | null {
  let held = globalThis.document?.activeElement ?? null;
  while (held?.shadowRoot?.activeElement) held = held.shadowRoot.activeElement;
  return held;
}
