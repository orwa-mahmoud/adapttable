import { inject, Injectable, Injector } from "@angular/core";

import { onBrowser } from "./platform";

/** How many ids of each kind the page has, for every application on it. */
const PAGE = new Map<string, number>();

/**
 * The next id of a kind among those given out, the page's own by default.
 *
 * @param kind - What the id starts with.
 * @param given - How many of each kind there are.
 * @returns The id.
 *
 * @internal
 */
export function nextElementId(kind: string, given = PAGE): string {
  const count = (given.get(kind) ?? 0) + 1;
  given.set(kind, count);
  return `${kind}-${String(count)}`;
}

/** The ids given out: per page in a browser, per request on a server. */
@Injectable({ providedIn: "root" })
class ElementIds {
  private readonly given = onBrowser(inject(Injector))
    ? PAGE
    : new Map<string, number>();

  next(kind: string): string {
    return nextElementId(kind, this.given);
  }
}

/**
 * An id for an element of this component, one of its kind on the page. A
 * server counts anew for each request, as the browser that hydrates the page
 * does, so the element keeps its id.
 *
 * @param kind - What the id starts with, such as `"adapttable-filter"`.
 * @param injector - The injector to use outside an injection context.
 * @returns The id.
 *
 * @public
 */
export function injectElementId(kind: string, injector?: Injector): string {
  return (injector?.get(ElementIds) ?? inject(ElementIds)).next(kind);
}
