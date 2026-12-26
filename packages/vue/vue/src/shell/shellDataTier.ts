/**
 * The table's data tier: a supplied source, the host's server page, or the
 * table's own rows, under the filters a feature brings.
 */
import { type FrontendEngineFactory, type TableSource } from "@adapttable/core";
import {
  createViewNotifier,
  type FeatureHostState,
  INACTIVE_TIER_ROWS,
  type TableStore,
  tierRows,
  warnDataTierMisuse,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  onScopeDispose,
  type ShallowRef,
  toValue,
  watch,
} from "vue";

import { flattenColumns } from "../columnDef";
import { type ComposedFeature } from "../features/tableFeature";
import type { partKeeper } from "../keptPart";
import { frontendRowModelOf } from "../source/rowModel";
import { useRequestedPaginationMode } from "../source/sourceLifecycle";
import { useFrontendDataWith } from "../source/useFrontendData";
import type { ResolvedTableOptions } from "./shellContract";
import { shellViewState, type ViewPlace } from "./shellViewState";
import { partsOf } from "./tableParts";

/**
 * Resolve the active data tier and the filter runtime it filters with. The
 * active tier owns the URL; an inactive one keeps private state.
 *
 * @param resolved - The resolved table options.
 * @param declarations - The composed features.
 * @param registered - The table's feature host.
 * @param supplied - A source the host supplied, if any.
 * @param viewPlace - Where the table keeps its view.
 * @param isMobile - Whether the viewport is a phone's.
 * @param keptPart - Makes the part of the tier a feature brings.
 * @returns The filter runtime and the table's source.
 */
export function useShellDataTier<TRow>(
  resolved: ComputedRef<ResolvedTableOptions<TRow>>,
  declarations: ComputedRef<readonly ComposedFeature<TRow>[]>,
  registered: ShallowRef<FeatureHostState<TRow>>,
  supplied: ComputedRef<TableSource<TRow> | undefined>,
  viewPlace: () => Omit<ViewPlace, "serving">,
  isMobile: Readonly<ShallowRef<boolean>>,
  tableStore: TableStore,
  keptPart: ReturnType<typeof partKeeper>
) {
  const filterTier = keptPart(
    () => partsOf(resolved.value).filterTier,
    (useTier) =>
      useTier({
        resolved,
        registered,
        supplied,
        source: (): TableSource<TRow> => tierSource.value,
      })
  );
  // The data tier: a supplied source (a server source among them), else the
  // table's own rows. While a source serves the table the frontend tier
  // keeps private state.
  const onFrontend = computed(() => {
    warnDataTierMisuse(supplied.value, toValue(resolved.value.data));
    return !supplied.value;
  });
  let columnSource: unknown;
  let columnLeaves: ReturnType<typeof flattenColumns<TRow>>["leaves"] = [];
  const tierColumns = (live: boolean) => {
    if (!live) return INACTIVE_TIER_ROWS;
    const input = toValue(resolved.value.columns);
    if (input === columnSource) return columnLeaves;
    columnSource = input;
    columnLeaves = input ? flattenColumns(input).leaves : [];
    return columnLeaves;
  };
  const frontend = useFrontendDataWith(
    () => ({
      ...resolved.value,
      store: tableStore,
      forceMobile: isMobile,
      data: tierRows(onFrontend.value, toValue(resolved.value.data)),
      columns: tierColumns(onFrontend.value),
      getRowId: resolved.value.rowKey,
      // Without filters, the host's own predicates are the ones above.
      ...filterTier.value?.options.value,
      createEngine: frontendRowModelOf(declarations.value) as
        FrontendEngineFactory<TRow> | undefined,
    }),
    shellViewState(
      () => ({ ...viewPlace(), serving: onFrontend.value }),
      tableStore
    )
  );
  useRequestedPaginationMode(
    () => supplied.value,
    () => toValue(resolved.value.paginationMode),
    () => frontend.value.paginationMode
  );
  // Once the frame is on screen, a frontend table's onViewChange hears
  // about a change; the mount is not one.
  const notifier = createViewNotifier<TRow>();
  onScopeDispose(notifier.dispose);
  const tierSource = computed(() => {
    notifier.note(frontend.value);
    return supplied.value ?? frontend.value;
  });
  watch(
    tierSource,
    () => {
      notifier.commit(
        onFrontend.value ? resolved.value.onViewChange : undefined
      );
    },
    { flush: "post" }
  );
  return {
    filterRuntime: computed(() => filterTier.value?.runtime.value),
    source: computed(() => filterTier.value?.source.value ?? tierSource.value),
  };
}
