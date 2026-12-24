/**
 * The live pins a table draws, built by the code `rowPinning()` brings. The
 * feature carries this module, so a table without pins never loads it.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  featureImplementation,
  featureOptionsOf,
  type MaybeSignal,
  readMaybe,
} from "@adapttable/angular";
import {
  type RowPinState,
  type TableLabels,
  type UrlStateAdapter,
} from "@adapttable/core";
import {
  devWarn,
  rowPinningBlockedWarning,
  rowPinningRequested,
  type RowPinningState,
  rowPinningUrlSync,
} from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  computed,
  effect,
  inject,
  Injector,
  type Signal,
  untracked,
} from "@angular/core";

/**
 * Options for {@link injectTableRowPinning}.
 *
 * @public
 */
export interface TableRowPinningOptions<TRow> {
  /** The composed features; pinning arms on `rowPinning`. */
  readonly features: readonly AdaptTableFeature[];
  /** Row identity. */
  readonly getRowId: (row: TRow) => string;
  /** The table's resolved labels, for the pin actions' names. */
  readonly labels: Signal<Required<TableLabels>>;
  /** Whether grouping or a tree is armed, which refuses pinning. */
  readonly blocked: Signal<boolean>;
  /** The table's URL backend. */
  readonly urlAdapter?: UrlStateAdapter;
  /** Whether the table syncs with the URL. */
  readonly urlSync?: boolean;
  /** The table's URL namespace. */
  readonly urlKey?: string;
  /** The injector to run in. */
  readonly injector?: Injector;
}

/** The pin options the feature writes. */
interface PinPatch {
  readonly rowPinningArmed?: boolean;
  readonly pinnedRowIds?: MaybeSignal<RowPinState>;
  readonly onPinnedRowIdsChange?: (next: RowPinState) => void;
}

/**
 * The live pin state over the table's rows.
 *
 * @param options - See {@link TableRowPinningOptions}.
 * @param caller - The function an error outside an injection context names.
 * @returns The state as a signal, or `undefined` when pinning is not composed.
 */
export function rowPinningOver<TRow>(
  options: TableRowPinningOptions<TRow>,
  caller: (...inputs: never[]) => unknown = rowPinningOver
): Signal<RowPinningState<TRow> | undefined> | undefined {
  const declared = featureOptionsOf(options.features) as PinPatch;
  const pinnedRowIds = computed(() => readMaybe(declared.pinnedRowIds));
  const requested = rowPinningRequested({
    ...declared,
    pinnedRowIds: untracked(pinnedRowIds),
  });
  const code = featureImplementation(
    options.features,
    FEATURE_IMPLEMENTATIONS.rowPinning
  );
  if (!requested || !code) return undefined;
  if (!options.injector) assertInInjectionContext(caller);
  const injector = options.injector ?? inject(Injector);
  const url = code.url({
    urlAdapter: options.urlAdapter,
    urlSync: rowPinningUrlSync({
      urlSync: options.urlSync,
      requested,
      pinnedRowIds: untracked(pinnedRowIds),
    }),
    urlKey: options.urlKey,
    injector,
  });
  const control = computed(() =>
    code.control({
      requested,
      pinnedRowIds: pinnedRowIds(),
      onPinnedRowIdsChange: declared.onPinnedRowIdsChange,
      urlPinnedRowIds: url.pinnedRowIds(),
      writeUrl: url.onPinnedRowIdsChange,
    })
  );
  const enabled = computed(() => !options.blocked());
  if (ngDevMode) {
    effect(
      () => {
        const warning = rowPinningBlockedWarning(requested, options.blocked());
        if (warning !== undefined) devWarn(warning);
      },
      { injector }
    );
  }
  const pinning = code.state<TRow>({
    enabled,
    pinnedRowIds: computed(() => control().pinnedRowIds),
    onPinnedRowIdsChange: (next) => {
      untracked(control).onPinnedRowIdsChange?.(next);
    },
    getRowId: options.getRowId,
    labels: computed(() => {
      const labels = options.labels();
      return {
        pinToTop: labels.pinToTop,
        pinToBottom: labels.pinToBottom,
        unpinRow: labels.unpinRow,
      };
    }),
    injector,
  });
  return computed(() => (enabled() ? pinning() : undefined));
}
