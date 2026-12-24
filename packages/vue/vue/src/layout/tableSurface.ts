/** What every kit's table component wires around the shell. */
import {
  onBeforeUnmount,
  onBeforeUpdate,
  type ShallowRef,
  shallowRef,
  watch,
} from "vue";

import type { DataTableSurface } from "../shell/shellContract";

/** The table's own elements, and the refs that fill them. @public */
export interface TableSurfaceRefs {
  /** The table's root element while it is mounted. */
  readonly root: Readonly<ShallowRef<HTMLElement | null>>;
  /** Hands the elements to the table's shell for as long as they are drawn. */
  readonly attach: (shell: {
    readonly setSurface: (surface: DataTableSurface | null) => void;
  }) => void;
  /** The root element's ref. */
  readonly rootRef: (element: HTMLElement | null) => void;
  /** The scroll box's ref. */
  readonly scrollRef: (element: HTMLElement | null) => void;
}

/**
 * Holds a table's root and scroll elements for its shell.
 *
 * @public
 */
export function useTableSurface(): TableSurfaceRefs {
  const root = shallowRef<HTMLElement | null>(null);
  const scroll = shallowRef<HTMLElement | null>(null);
  const surface = {
    rootElement: () => root.value,
    scrollElement: () => scroll.value,
  };
  return {
    root,
    attach: (shell) => {
      watch([root, scroll], () => shell.setSurface(surface), {
        immediate: true,
        flush: "sync",
      });
      onBeforeUnmount(() => shell.setSurface(null));
    },
    rootRef: (element) => {
      root.value = element;
    },
    scrollRef: (element) => {
      scroll.value = element;
    },
  };
}

/**
 * The host's card and footer slots as refs, so what is drawn with them is
 * drawn again when the host hands new ones.
 *
 * @param slots - The table component's slots.
 *
 * @public
 */
export function useHostSlots<TCard, TFooter>(slots: {
  readonly card?: TCard;
  readonly footer?: TFooter;
}): {
  readonly card: Readonly<ShallowRef<TCard | undefined>>;
  readonly footer: Readonly<ShallowRef<TFooter | undefined>>;
} {
  const card = shallowRef(slots.card);
  const footer = shallowRef(slots.footer);
  onBeforeUpdate(() => {
    card.value = slots.card;
    footer.value = slots.footer;
  });
  return { card, footer };
}

/**
 * What a kit's table is given when the app leaves a prop out. Vue reads a
 * missing boolean as `false`; one that means "not said" is `undefined` here.
 *
 * @public
 */
export const TABLE_PROP_DEFAULTS = {
  searchable: true,
  pager: true,
  forceMobile: undefined,
  urlSync: undefined,
  multiSort: undefined,
  fitColumns: undefined,
  collapsibleColumnGroups: undefined,
  scrollToTopOnChange: undefined,
  isLoading: undefined,
  isFetching: undefined,
};
