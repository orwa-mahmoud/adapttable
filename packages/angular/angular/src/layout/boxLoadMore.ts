/**
 * Further pages for rows that scroll in a box of their own.
 *
 * The load-more area sits below that box and stays in view however many rows
 * the box holds, so the box's own scrolling asks for them instead.
 */
import { watchBoxEnd } from "@adapttable/core/binding";
import {
  effect,
  type EffectRef,
  type Injector,
  type Signal,
} from "@angular/core";

/** What {@link boxLoadMore} follows. */
export interface BoxLoadMoreInput {
  /** The box the rows scroll in, once it is drawn. */
  readonly box: Signal<HTMLElement | null>;
  /** Whether a page is left to load. */
  readonly enabled: Signal<boolean>;
  /** Rows drawn so far: each page that adds some watches the box anew. */
  readonly itemCount: Signal<number>;
  readonly loadMore: () => void;
  readonly injector: Injector;
}

/** Load the next rows each time the box nears its end. */
export function boxLoadMore({
  box,
  enabled,
  itemCount,
  loadMore,
  injector,
}: BoxLoadMoreInput): EffectRef {
  return effect(
    (onCleanup) => {
      const target = box();
      itemCount();
      if (target === null || !enabled()) return;
      onCleanup(watchBoxEnd(target, loadMore));
    },
    { injector }
  );
}
