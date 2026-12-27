/**
 * The rows a long table draws while its row window is on the way.
 *
 * A table mounted in the browser draws its first screenful, with the rest of
 * the body held open as one spacer, in the shape the window draws: the rows
 * keep their keys and their elements when the window takes over. A table that
 * already shows its rows keeps them: one drawn from server HTML, or one that
 * grew past the count with its rows on screen. A print draws every row.
 */
import { firstWindow, VIRTUAL_OVERSCAN } from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  getCurrentInstance,
  onBeforeMount,
  shallowRef,
  watch,
  watchPostEffect,
} from "vue";

import type { TableBodyProjection } from "../layout/modelChannels";
import type { TableBodySlot, TableRowModel } from "../layout/tableModels";
import {
  projectedRowPinned,
  projectedRowSpans,
} from "../rows/projectedRowMarks";
import {
  type BodySections,
  bodySections,
  slotSizing,
  type windowedCards,
  windowedDesktop,
  type WindowedRows,
  windowEntrySize,
  type WindowSizeOptions,
} from "../specialized/bodyWindowSlots";

/** What {@link useFirstScreenful} reads. */
export interface FirstScreenfulInput<TRow> {
  /** The window is wanted, and its file is neither loaded nor failed. */
  readonly pending: () => boolean;
  /** The whole body. */
  readonly body: () => TableBodyProjection<TRow>;
  /** Whether the table draws cards. */
  readonly cards: () => boolean;
  /** Cuts the cards to a window, when the table draws any. */
  readonly cutCards: () => typeof windowedCards | undefined;
  /** The table's window options. */
  readonly options: () => WindowSizeOptions;
  /** Brings the page up to date at once, for a print. */
  readonly drawNow?: () => void;
  /** The dataset's row count, for the positions the drawn rows state. */
  readonly rowCount: () => number;
}

/** A body cut to its first screenful. */
export interface FirstScreenful<TRow> {
  /** The body to draw. */
  readonly body: TableBodyProjection<TRow>;
  /** How many scrolled entries it holds. */
  readonly held: number;
}

/** A first screenful is not measured: its rows take no measuring ref. */
const unmeasured = (): (() => void) => noRef;
const noRef = (): void => undefined;

/**
 * One surface's scrolled entries and their sizes, or nothing when the surface
 * cannot be cut: a row spans others, or a row was built outside the
 * projection, so what it pins or spans is not known without building it.
 */
function cutSections<TRow>(
  surface: {
    readonly rows: readonly TableRowModel<TRow>[];
    readonly bodySlots?: readonly TableBodySlot<TRow>[];
  },
  fallback: number
):
  | {
      readonly sections: BodySections<TRow>;
      readonly estimate: (index: number) => number;
    }
  | undefined {
  const slots = surface.bodySlots;
  if (!slots) {
    // A body with no slots holds plain rows: none pinned, none spanning, none
    // with a height of its own.
    return {
      sections: {
        before: [],
        scroll: surface.rows.map((wiring): TableBodySlot<TRow> => ({
          kind: "row",
          key: wiring.key,
          wiring,
        })),
        after: [],
      },
      estimate: () => fallback,
    };
  }
  const unknown = slots.some(
    (slot) =>
      slot.kind === "row" &&
      (projectedRowPinned(slot.wiring) === undefined ||
        projectedRowSpans(slot.wiring) !== false)
  );
  if (unknown) return undefined;
  const sections = bodySections(slots);
  return {
    sections,
    estimate: slotSizing(sections.scroll, fallback).estimate,
  };
}

/**
 * The first screenful of a body whose window is on the way.
 *
 * Call it in the table's setup. Outside a component nothing is cut: whether
 * the rows came from server HTML cannot be known there.
 *
 * @param input - The pending flag, the body and the window options.
 * @returns The cut body, or nothing when the table draws its body as it is.
 */
export function useFirstScreenful<TRow>(
  input: FirstScreenfulInput<TRow>
): ComputedRef<FirstScreenful<TRow> | undefined> {
  const instance = getCurrentInstance();
  // The scrolled entries the committed draw holds. Read when the cut is
  // decided, not tracked: the entries on screen then are what count.
  let drawn = instance ? 0 : Number.POSITIVE_INFINITY;
  const printing = shallowRef(false);
  const keptRows: WindowedRows<TRow> = new WeakMap();
  const keptCards: WindowedRows<TRow> = new WeakMap();
  const cut = computed((): FirstScreenful<TRow> | undefined => {
    if (!input.pending() || printing.value) return undefined;
    const body = input.body();
    const cards = input.cards();
    const options = input.options();
    const found = cutSections(
      cards ? body.mobile : body.desktop,
      windowEntrySize(options, cards)
    );
    if (!found) return undefined;
    const { sections, estimate } = found;
    const count = sections.scroll.length;
    const first = firstWindow({
      count,
      estimate,
      overscan: options.virtualOverscan ?? VIRTUAL_OVERSCAN,
      viewport:
        typeof options.maxHeight === "number" ? options.maxHeight : undefined,
    });
    const held = first.indices.length;
    // Rows already on screen stay: cutting them would move the page under
    // the reader and drop the focus of a row further down.
    if (held >= count || drawn > held) return undefined;
    const rowCount = input.rowCount();
    const cutCards = cards ? input.cutCards() : undefined;
    if (cutCards) {
      const mobile = cutCards(body.mobile, {
        window: first,
        rowCount,
        measure: unmeasured,
        sections,
        kept: keptCards,
      });
      return { held, body: { desktop: body.desktop, mobile } };
    }
    return {
      held,
      body: {
        desktop: windowedDesktop(body.desktop, {
          window: first,
          rowCount,
          measure: unmeasured,
          sections,
          kept: keptRows,
        }),
        // A getter: the cards of a table drawing rows are built only if
        // something asks for them.
        get mobile() {
          return body.mobile;
        },
      },
    };
  });
  if (instance) {
    // An element before the first render is the server's: that pass draws
    // every row, as the server did.
    onBeforeMount(() => {
      if (instance.vnode.el !== null) drawn = Number.POSITIVE_INFINITY;
    });
    watchPostEffect(() => {
      const screenful = cut.value;
      if (screenful) {
        drawn = screenful.held;
        return;
      }
      const body = input.body();
      const surface = input.cards() ? body.mobile : body.desktop;
      drawn = (surface.bodySlots ?? surface.rows).length;
    });
  }
  // A print draws every row, and they stay until the window arrives.
  watch(
    input.pending,
    (pending, _previous, onCleanup) => {
      if (!pending || typeof window === "undefined") return;
      const drawAll = (): void => {
        printing.value = true;
        input.drawNow?.();
      };
      window.addEventListener("beforeprint", drawAll);
      onCleanup(() => {
        window.removeEventListener("beforeprint", drawAll);
      });
    },
    { immediate: true }
  );
  return cut;
}
