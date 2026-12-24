/**
 * Row reordering for Angular: core's grab / drag / keyboard model, published
 * as a signal so the grip and drop targets stay in sync with the table.
 * `rowReorder()` carries this module, so a table without it never loads it.
 */
import {
  type AdaptTableFeature,
  type Attrs,
  FEATURE_IMPLEMENTATIONS,
  featureImplementation,
  fromStore,
  type MaybeSignal,
  readMaybe,
} from "@adapttable/angular";
import {
  type CssProperties,
  type RowDragEvent,
  type RowKeyEvent,
  type TableRuntime,
} from "@adapttable/core";
import {
  isRtlElement,
  rowReorderDropCellStyle,
  type RowReorderState as NeutralRowReorderState,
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

import type { RowReorderFeature } from "../features/rowReorderContracts";

/**
 * Headless reorder state — core's contract with Angular's drag and key events.
 *
 * @public
 */
export type RowReorderState<TRow> = NeutralRowReorderState<
  TRow,
  DragEvent,
  KeyboardEvent
>;

/** A drag's paint, laid over what an element already carries. */
export interface DragPaint {
  /** The drop edge alone, for a cell with one style binding. */
  readonly boxShadow: CssProperties["boxShadow"];
  /** An element's attributes with the paint over its own style. */
  readonly over: (attrs: Attrs) => Attrs;
}

/** One body row as the desktop table draws it. */
interface DesktopRow<TRow> {
  readonly row: TRow;
  readonly index: number;
  readonly rowAttrs: Attrs;
}

/** What the desktop table draws of a drag. */
export interface DesktopDrag<TRow> {
  /** A row's attributes with the handlers that take a drop. */
  readonly rowAttrs: (
    entry: DesktopRow<TRow>,
    windowStart: () => number
  ) => Attrs;
  /**
   * The marks and paint of one row. A cell with a background of its own
   * covers what its row paints, so the cells take the drop edge too.
   */
  readonly marks: (
    rowId: string,
    localIndex: number
  ) => {
    readonly dragging: string | null;
    readonly drop: string | null;
    readonly paint: DragPaint | undefined;
    readonly cells: DragPaint | undefined;
  };
}

/** The reorder state with what the desktop table draws of it. */
export type DrawnRowReorder<TRow> = RowReorderState<TRow> & {
  readonly desktop?: DesktopDrag<TRow>;
};

/** A drop line is drawn over the shadow the element already has. */
function dragPaint(paint: CssProperties | undefined): DragPaint | undefined {
  if (paint === undefined) return undefined;
  const { boxShadow } = paint;
  return {
    boxShadow,
    over: (attrs) => {
      const own = attrs.style as CssProperties | undefined;
      const shadow = own?.boxShadow;
      const both = boxShadow && shadow && shadow !== "none";
      return {
        ...attrs,
        style: {
          ...own,
          ...paint,
          ...(both ? { boxShadow: `${boxShadow}, ${shadow}` } : {}),
        },
      };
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
 * The reorder state over features that may be declared again: a lifted row
 * stays lifted, and its drop reaches the handler declared last.
 *
 * @param options - The features, the live table they move rows of, and the
 *   injector to run effects in.
 * @param caller - The function an error outside an injection context names.
 * @returns The state as a signal, or `undefined` when the feature is off.
 */
export function rowReorderOver<TRow>(
  options: {
    readonly features: MaybeSignal<readonly AdaptTableFeature[]>;
    readonly runtime: () => TableRuntime<TRow>;
    readonly injector?: Injector;
  },
  caller: (...inputs: never[]) => unknown = rowReorderOver
): Signal<DrawnRowReorder<TRow>> | undefined {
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
  effect(
    () => {
      controller.configure(controllerOptions());
    },
    { injector }
  );
  destroyRef.onDestroy(controller.connect());

  const dropProps: RowReorderState<TRow>["dropProps"] = (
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
  const dropRow: DesktopDrag<TRow>["rowAttrs"] = (entry, windowStart) => {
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

  const snapshot = fromStore(controller, { injector });
  return computed((): DrawnRowReorder<TRow> => {
    const {
      lifted,
      overIndex,
      overPosition,
      pendingMove,
      hostConfirmPending,
      announcement,
    } = snapshot();
    const rowAttrs: RowReorderState<TRow>["rowAttrs"] = (rowId, localIndex) =>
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
            paint: dragPaint(marks.style),
            cells: dragPaint(rowReorderDropCellStyle(edge)),
          };
        },
      },
    };
  });
}
