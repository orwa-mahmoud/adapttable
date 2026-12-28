/**
 * Row reordering for Angular: core's grab / drag / keyboard model, published
 * as a signal so the grip and drop targets stay in sync with the table.
 * `rowReorder()` carries this function, so a table without it never loads it.
 */
import {
  type CssProperties,
  type RowDragEvent,
  type RowKeyEvent,
  type RowReorderHandler,
  type RowReorderOptions,
  type TableRuntime,
} from "@adapttable/core";
import {
  isRtlElement,
  rowReorderDropCellStyle,
  type RowReorderState,
} from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  type Signal,
} from "@angular/core";

import type { Attrs } from "../attrContracts";
import { type AdaptTableFeature, featureImplementation } from "../featureHost";
import { FEATURE_IMPLEMENTATIONS } from "../featureImplementations";
import { fromStore, type MaybeSignal, readMaybe } from "../store";

/** The parts of the feature the state is built from. */
interface RowReorderFeature<TRow> extends AdaptTableFeature {
  readonly onRowReorder: RowReorderHandler<TRow>;
  readonly options?: RowReorderOptions<TRow>;
}

/** One body row as the desktop table draws it. */
interface DesktopRow<TRow> {
  readonly row: TRow;
  readonly index: number;
  readonly rowAttrs: Attrs;
}

type ReorderState<TRow> = RowReorderState<TRow, DragEvent, KeyboardEvent>;
type DrawnReorder<TRow> = ReturnType<
  NonNullable<ReturnType<typeof rowReorderModel<TRow>>>
>;

/** A drop line is drawn over the shadow the element already has. */
function painted(attrs: Attrs, paint: CssProperties): Attrs {
  const own = attrs.style as CssProperties | undefined;
  const shadow = own?.boxShadow;
  return {
    ...attrs,
    style: {
      ...own,
      ...paint,
      ...(paint.boxShadow && shadow && shadow !== "none"
        ? { boxShadow: `${paint.boxShadow}, ${shadow}` }
        : {}),
    },
  };
}

function rowReorderFeatureOf<TRow>(
  features: readonly AdaptTableFeature[]
): RowReorderFeature<TRow> | undefined {
  return features.find(
    (feature): feature is RowReorderFeature<TRow> =>
      feature.id === "row-reorder"
  );
}

/**
 * Map a DOM drag event to core's drag shape. A null `dataTransfer` (some
 * browsers during cancelled gestures) yields `undefined` so the controller
 * is never handed a lie.
 */
function toRowDrag(event: DragEvent): RowDragEvent | undefined {
  const { dataTransfer } = event;
  if (!dataTransfer) return undefined;
  return {
    dataTransfer,
    clientY: event.clientY,
    currentTarget: event.currentTarget as RowDragEvent["currentTarget"],
    preventDefault: () => {
      event.preventDefault();
    },
  };
}

/** Map a DOM key event to core's key shape. */
function toRowKey(event: KeyboardEvent): RowKeyEvent {
  return {
    key: event.key,
    currentTarget:
      event.currentTarget instanceof HTMLElement ? event.currentTarget : null,
    preventDefault: () => {
      event.preventDefault();
    },
  };
}

/**
 * Runs a row reorder implementation over a table. The features may be
 * declared again: a lifted row stays lifted, and its drop reaches the handler
 * declared last. The `rowReorder` feature files it.
 *
 * @param options - The features, the live table they move rows of, and the
 *   injector to run effects in.
 * @param caller - The function an error outside an injection context names.
 * @returns The state as a signal, or `undefined` when the feature is off.
 *   `desktop` is what the desktop table draws of a drag: a row's attributes
 *   with the handlers that take a drop, one row's marks and paint, and an
 *   element's attributes with that paint over its own style. A cell with a
 *   background of its own covers what its row paints, so `cells` holds the
 *   drop edge for them.
 *
 * @public
 */
export function rowReorderModel<TRow>(
  options: {
    readonly features: MaybeSignal<readonly AdaptTableFeature[]>;
    readonly runtime: () => TableRuntime<TRow>;
    readonly injector?: Injector;
  },
  caller: (...inputs: never[]) => unknown = rowReorderModel
):
  | Signal<
      RowReorderState<TRow, DragEvent, KeyboardEvent> & {
        readonly desktop: {
          readonly rowAttrs: (
            entry: {
              readonly row: TRow;
              readonly index: number;
              readonly rowAttrs: Attrs;
            },
            windowStart: () => number
          ) => Attrs;
          readonly marks: (
            rowId: string,
            localIndex: number
          ) => {
            readonly dragging: string | null;
            readonly drop: string | null;
            readonly paint: CssProperties | undefined;
            readonly cells: CssProperties | undefined;
          };
          readonly painted: (attrs: Attrs, paint: CssProperties) => Attrs;
        };
      }
    >
  | undefined {
  const features = readMaybe(options.features);
  const composed = rowReorderFeatureOf<TRow>(features);
  const code = featureImplementation(
    features,
    FEATURE_IMPLEMENTATIONS.rowReorder
  );
  if (!composed || !code) return undefined;
  if (!options.injector) assertInInjectionContext(caller);
  const injector = options.injector ?? inject(Injector);
  const destroyRef = injector.get(DestroyRef);
  const runtime = options.runtime();
  const controllerOptions = () => {
    const feature =
      rowReorderFeatureOf<TRow>(readMaybe(options.features)) ?? composed;
    return {
      ...code.runtimeOptions(runtime, feature.onRowReorder, feature.options),
      isRtl: isRtlElement,
    };
  };
  const controller = code.controller<TRow>(controllerOptions());
  const snapshot = fromStore(controller, { injector });
  effect(
    () => {
      // A held row that leaves the data ends its move, so the rows are
      // followed while one is held.
      if (snapshot().lifted !== null) runtime.rowAt(0);
      controller.configure(controllerOptions());
    },
    { injector }
  );
  destroyRef.onDestroy(controller.connect());

  const dropProps: ReorderState<TRow>["dropProps"] = (
    localIndex,
    row,
    windowStart
  ) => ({
    onDragOver: (event) => {
      const drag = toRowDrag(event);
      if (!drag) return;
      controller.dragOver(drag, localIndex);
    },
    onDrop: (event) => {
      const drag = toRowDrag(event);
      if (!drag) return;
      controller.drop(drag, localIndex, row, windowStart);
    },
  });
  // Each row's attributes with its drop handlers, held while the row stands.
  const dropRows = new WeakMap<DesktopRow<TRow>, Attrs>();
  const dropRow = (
    entry: DesktopRow<TRow>,
    windowStart: () => number
  ): Attrs => {
    const held = dropRows.get(entry);
    if (held !== undefined) return held;
    const target = () => dropProps(entry.index, entry.row, windowStart());
    const attrs = {
      ...entry.rowAttrs,
      onDragOver: (event: DragEvent) => {
        target().onDragOver(event);
      },
      onDrop: (event: DragEvent) => {
        target().onDrop(event);
      },
    };
    dropRows.set(entry, attrs);
    return attrs;
  };

  return computed((): DrawnReorder<TRow> => {
    const {
      lifted,
      overIndex,
      overPosition,
      pendingMove,
      hostConfirmPending,
      announcement,
    } = snapshot();
    const rowAttrs: ReorderState<TRow>["rowAttrs"] = (rowId, localIndex) =>
      code.rowAttributes(
        { lifted, overIndex, overPosition },
        rowId,
        localIndex
      );
    return {
      lifted,
      overIndex,
      overPosition,
      pendingMove,
      hostConfirmPending,
      announcement,
      isLifted: (rowId) => lifted?.rowId === rowId,
      isMovePending: (row) =>
        code.isMovePending(
          pendingMove,
          row,
          (entry) => runtime.view()?.getRowId(entry) ?? ""
        ),
      dragProps: (rowId, localIndex) => ({
        draggable: true,
        onDragStart: (event) => {
          const drag = toRowDrag(event);
          if (!drag) {
            event.preventDefault();
            return;
          }
          controller.dragStart(drag, rowId, localIndex);
        },
        onDragEnd: () => {
          controller.dragEnd();
        },
      }),
      dropProps,
      handleKeyDown: (event, rowId, localIndex, row, windowStart, rowCount) => {
        controller.keyDown(toRowKey(event), {
          rowId,
          localIndex,
          row,
          windowStart,
          rowCount,
        });
      },
      moveBy: controller.moveBy,
      moveMenu: controller.moveMenu,
      selectMoveTarget: controller.selectMoveTarget,
      confirmMove: controller.confirmMove,
      cancelMove: controller.cancelMove,
      rowAttrs,
      desktop: {
        rowAttrs: dropRow,
        marks: (rowId, localIndex) => {
          const marks = rowAttrs(rowId, localIndex);
          const edge = marks["data-drop"];
          return {
            dragging: marks["data-dragging"] ?? null,
            drop: edge ?? null,
            paint: marks.style,
            cells: rowReorderDropCellStyle(edge),
          };
        },
        painted,
      },
    };
  });
}
