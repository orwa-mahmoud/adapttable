import { reusesServerRender } from "@adapttable/angular";
import {
  afterNextRender,
  inject,
  Injector,
  type Signal,
  signal,
} from "@angular/core";

import { onBrowser } from "./platform";

/**
 * Whether the browser has drawn this component, for a kit whose library
 * needs the element in the page before it opens anything from it.
 *
 * @returns `true` from the end of the first draw.
 *
 * @public
 */
export function injectDrawn(): Signal<boolean> {
  const drawn = signal(false);
  afterNextRender(() => {
    drawn.set(true);
  });
  return drawn.asReadonly();
}

/**
 * Whether this component may open a library's own layer. A layer has no place
 * in a server's markup, so a dialog that starts open waits on the server, and
 * in the draw that hydrates its page. Read it while the component is built.
 *
 * @returns `true` at once in a browser, or once the page is hydrated.
 *
 * @public
 */
export function injectHydrated(): Signal<boolean> {
  const injector = inject(Injector);
  return onBrowser(injector) && !reusesServerRender(injector)
    ? signal(true).asReadonly()
    : injectDrawn();
}
