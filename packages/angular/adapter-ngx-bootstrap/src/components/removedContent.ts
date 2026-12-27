/**
 * A press inside an open surface may remove the control it landed on. The
 * event still bubbles through the surface, so stop it there: a listener on the
 * document would look for the removed control, not find it inside, and close
 * the surface.
 *
 * @param event - The press, as it reaches the surface.
 */
export function keepRemovedContentInside(event: MouseEvent): void {
  if (event.target instanceof Node && !event.target.isConnected)
    event.stopPropagation();
}
