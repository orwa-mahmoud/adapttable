import { DestroyRef, ElementRef, inject, Injector } from "@angular/core";

import { onBrowser } from "../hooks/platform";

/**
 * What a kit's library keeps its open overlays in.
 *
 * @public
 */
export interface OverlayList<TOverlay> {
  add: (overlay: TOverlay) => void;
  remove: (overlay: TOverlay) => void;
}

/**
 * Call back once an element is taken off the page with its view kept alive,
 * as a route reuse strategy does.
 *
 * @param element - The element to watch.
 * @param leave - Called once, when it is no longer on the page.
 * @returns Stops watching.
 *
 * @public
 */
export function whenTakenAway(element: Element, leave: () => void): () => void {
  const watch = new MutationObserver(() => {
    if (element.isConnected) return;
    watch.disconnect();
    leave();
  });
  for (const page of new Set([element.ownerDocument, element.getRootNode()]))
    watch.observe(page, { childList: true, subtree: true });
  return () => {
    watch.disconnect();
  };
}

/**
 * The library's list of open overlays, as one table sees it. An overlay is
 * drawn outside the table, so a page a router keeps for later would leave it
 * behind, over the next page and first in line for its keys. The overlays a
 * table opens close as the table is taken off the page.
 *
 * Call it in a provider of the table's component.
 *
 * @param list - The library's own list.
 * @returns The list to give the table's overlays.
 *
 * @public
 */
export function closeWithTable<TOverlay extends { detach: () => unknown }>(
  list: OverlayList<TOverlay>
): OverlayList<TOverlay> {
  // A server draws a page once, and takes nothing off it.
  if (!onBrowser(inject(Injector))) return list;
  const table = inject<ElementRef<Element>>(ElementRef).nativeElement;
  const open = new Set<TOverlay>();
  let stop = (): void => undefined;
  inject(DestroyRef).onDestroy(() => {
    stop();
  });
  return {
    add: (overlay) => {
      if (open.size === 0)
        stop = whenTakenAway(table, () => {
          for (const left of [...open].reverse()) left.detach();
        });
      open.add(overlay);
      list.add(overlay);
    },
    remove: (overlay) => {
      open.delete(overlay);
      if (open.size === 0) stop();
      list.remove(overlay);
    },
  };
}
