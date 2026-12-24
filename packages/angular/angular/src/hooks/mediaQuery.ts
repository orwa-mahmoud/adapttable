import { notifyLayoutChange } from "@adapttable/core/binding";
/**
 * Whether a CSS media query matches, as a signal that follows the viewport.
 */
import {
  afterNextRender,
  assertInInjectionContext,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  type Signal,
  signal,
} from "@angular/core";

import type { InjectorOptions } from "../injectorOptions";
import { onBrowser } from "./platform";

/**
 * The attribute Angular's server render leaves on a component's element.
 * Hydration reads it, and removes it, as it creates that component over the
 * server's markup: it is there only while the component is constructed.
 */
const SERVER_RENDER_MARK = "ngh";

/** A directive on a container has a comment for its element. */
function isElement(node: Node | undefined): node is Element {
  return node?.nodeType === Node.ELEMENT_NODE;
}

/** Elements Angular hydrates, from their creation to the end of that draw. */
const hydratingHosts = new WeakSet<Element>();

/**
 * Whether the component the injector belongs to is still in the draw that
 * reuses the markup a server made for it. The first query a component asks
 * for while it is constructed notes its element, so a query it asks for
 * later in that draw gets the same answer.
 *
 * @param injector - The injector the caller runs in.
 * @returns True until that component's first draw is done.
 *
 * @public
 */
export function reusesServerRender(injector: Injector): boolean {
  const host = injector.get<ElementRef<Node> | null>(ElementRef, null, {
    optional: true,
  })?.nativeElement;
  if (!isElement(host)) return false;
  if (hydratingHosts.has(host)) return true;
  if (!host.hasAttribute(SERVER_RENDER_MARK)) return false;
  hydratingHosts.add(host);
  afterNextRender(
    () => {
      hydratingHosts.delete(host);
    },
    { injector }
  );
  return true;
}

/**
 * A signal that is `true` while the media query matches. On the server, or
 * without `matchMedia`, it is `false`.
 *
 * A component Angular hydrates starts from `false` as well, the answer its
 * server gave, and takes the viewport's own once that first draw is done:
 * a first draw that differs from the server's cannot reuse its markup.
 *
 * @param query - The media query, e.g. `(max-width: 768px)`.
 * @param injector - The injector to run in. Omit inside an injection context.
 * @returns The signal.
 *
 * @public
 */
export function injectMediaQuery(
  query: string,
  { injector }: InjectorOptions = {}
): Signal<boolean> {
  if (!injector) assertInInjectionContext(injectMediaQuery);
  const context = injector ?? inject(Injector);
  if (!onBrowser(context) || typeof globalThis.matchMedia !== "function") {
    return signal(false).asReadonly();
  }
  const list = globalThis.matchMedia(query);
  const hydrating = reusesServerRender(context);
  const matches = signal(hydrating ? false : list.matches);
  if (hydrating) {
    afterNextRender(
      () => {
        if (list.matches) notifyLayoutChange();
        matches.set(list.matches);
      },
      { injector: context }
    );
  }
  const onChange = (event: MediaQueryListEvent): void => {
    notifyLayoutChange();
    matches.set(event.matches);
  };
  list.addEventListener("change", onChange);
  context.get(DestroyRef).onDestroy(() => {
    list.removeEventListener("change", onChange);
  });
  return matches.asReadonly();
}
