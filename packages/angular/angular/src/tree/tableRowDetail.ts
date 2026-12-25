import {
  type AdaptTableFeature,
  featureOptionsOf,
  injectRowExpansion,
  type MaybeSignal,
  type NestedTableFor,
  readMaybe,
  type Renderer,
  type RowDetailContext,
} from "@adapttable/angular";
import { type RowExpansionState } from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  computed,
  inject,
  Injector,
  type Signal,
  type Type,
  untracked,
} from "@angular/core";

import { AdaptRowDetail } from "./nestedTable";

/**
 * The live row detail while `rowDetail()` or `nestedTable()` is composed.
 *
 * @public
 */
export interface TableRowDetail<TRow> {
  /** Which rows are open. */
  readonly expansion: RowExpansionState;
  /** The host's own detail renderer. */
  readonly render: Renderer<RowDetailContext<TRow>> | undefined;
  /** The nested table for a row. */
  readonly nested: NestedTableFor<TRow> | undefined;
  /**
   * Draws one open row. Its inputs are `row`, `render`, `nested` and `parent`.
   */
  readonly panel: Type<unknown>;
}

/**
 * Options for {@link injectRowDetail}.
 *
 * @public
 */
export interface RowDetailInjectOptions {
  /** The composed features; detail arms on `rowDetail` or `nestedTable`. */
  readonly features: readonly AdaptTableFeature[];
  /** The injector to run in. */
  readonly injector?: Injector;
}

/** The detail options the two features write. */
interface DetailPatch<TRow> {
  readonly renderRowDetail?: Renderer<RowDetailContext<TRow>>;
  readonly nestedTable?: NestedTableFor<TRow>;
  readonly defaultExpandedRowIds?: readonly string[];
  readonly expandedRowIds?: MaybeSignal<readonly string[]>;
  readonly onExpandedRowIdsChange?: (ids: string[]) => void;
}

/**
 * The live row detail while `rowDetail()` or `nestedTable()` is composed,
 * `undefined` when neither is.
 *
 * @param options - See {@link RowDetailInjectOptions}.
 * @returns The model as a signal, or `undefined` when neither is composed.
 *
 * @public
 */
export function injectRowDetail<TRow>(
  options: RowDetailInjectOptions
): Signal<TableRowDetail<TRow>> | undefined {
  const declared = featureOptionsOf(options.features);
  return rowDetailOver(options, () => declared);
}

/**
 * {@link injectRowDetail} over options read as they are now.
 *
 * @param options - See {@link RowDetailInjectOptions}.
 * @param live - Reads the composed options the detail draws with.
 * @returns The model as a signal, or `undefined` when neither is composed.
 */
export function rowDetailOver<TRow>(
  options: RowDetailInjectOptions,
  live: () => DetailPatch<TRow>
): Signal<TableRowDetail<TRow>> | undefined {
  const armed = options.features.some(
    (feature) => feature.id === "row-detail" || feature.id === "nested-table"
  );
  if (!armed) return undefined;
  if (!options.injector) assertInInjectionContext(injectRowDetail);
  const injector = options.injector ?? inject(Injector);
  const expansion = injectRowExpansion({
    expandedIds: computed(() => {
      const { expandedRowIds } = live();
      return expandedRowIds === undefined
        ? undefined
        : readMaybe(expandedRowIds);
    }),
    defaultExpandedIds: untracked(live).defaultExpandedRowIds,
    onExpandedIdsChange: (ids) => {
      untracked(live).onExpandedRowIdsChange?.(ids);
    },
    injector,
  });
  return computed(() => {
    const { renderRowDetail, nestedTable } = live();
    return {
      expansion: expansion(),
      render: renderRowDetail,
      nested: nestedTable,
      panel: AdaptRowDetail,
    };
  });
}
