/**
 * The live pins a table draws, built by the code `rowPinning()` brings. The
 * feature carries this function, so a table without pins never loads it.
 */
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

import {
  type AdaptTableFeature,
  featureImplementation,
  featureOptionsOf,
} from "../featureHost";
import { FEATURE_IMPLEMENTATIONS } from "../featureImplementations";
import { type MaybeSignal, readMaybe } from "../store";

/** The pin options the feature writes. */
interface PinPatch {
  readonly rowPinningArmed?: boolean;
  readonly pinnedRowIds?: MaybeSignal<RowPinState>;
  readonly onPinnedRowIdsChange?: (next: RowPinState) => void;
}

/**
 * Runs a row pinning implementation over a table. The `rowPinning` feature
 * files it.
 *
 * @param options - The composed features, row identity, the labels, whether
 *   groups or a tree refuse pins, and the URL the lists are kept in.
 * @param caller - The function an error outside an injection context names.
 * @returns The state as a signal, or `undefined` when pinning is not composed.
 *
 * @public
 */
export function rowPinningModel<TRow>(
  options: {
    readonly features: readonly AdaptTableFeature[];
    readonly getRowId: (row: TRow) => string;
    readonly labels: Signal<Required<TableLabels>>;
    readonly blocked: Signal<boolean>;
    readonly urlAdapter?: UrlStateAdapter;
    readonly urlSync?: boolean;
    readonly urlKey?: string;
    readonly injector?: Injector;
  },
  caller: (...inputs: never[]) => unknown = rowPinningModel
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
