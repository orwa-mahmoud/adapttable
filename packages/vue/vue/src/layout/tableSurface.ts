/** What every kit's table component wires around the shell. */
import type { FeatureSlotKey, SlotFill } from "@adapttable/core/binding";
import {
  onBeforeUnmount,
  onBeforeUpdate,
  type ShallowRef,
  shallowRef,
  type VNodeChild,
  watch,
} from "vue";

import { renderFeatureSlot } from "../features/tableFeature";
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
 * Draws a control that only a feature brings.
 *
 * @param slot - The feature's slot.
 * @param fills - What the table's features fill.
 * @param props - What the slot is drawn with.
 * @param missing - Says which feature to add when none fills the slot.
 *
 * @throws When no feature fills the slot.
 *
 * @public
 */
export function renderRequiredSlot<TProps>(
  slot: FeatureSlotKey<TProps>,
  fills: ReadonlyMap<string, readonly SlotFill<VNodeChild>[]>,
  props: TProps,
  missing: string
): VNodeChild[] {
  if (!fills.get(slot.id)?.length) throw new Error(missing);
  return renderFeatureSlot(slot, fills, props);
}
