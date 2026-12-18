/**
 * Where a Vuestic UI overlay mounts: the value its `teleport` prop takes. By
 * default it stays beside its trigger, inside the surface that owns it, so an
 * outside click on a filter panel never mistakes the menu for the page. A
 * caller that portals names its own element or selector; with neither,
 * Vuestic UI mounts the overlay on the body.
 */
export function popupContainer(
  teleported: boolean,
  appendTo?: HTMLElement | string
): (trigger?: HTMLElement | null) => HTMLElement | string | undefined {
  if (teleported) return () => appendTo;
  return (trigger) => trigger?.parentElement ?? undefined;
}
