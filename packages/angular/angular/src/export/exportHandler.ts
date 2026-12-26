/**
 * The Export button's click handler, for CSV and for the XLSX and PDF writers.
 *
 * Core's export controller owns the run. This subscribes to it, abandons the
 * run on destroy, and derives the caption, the announcement and the progress
 * surface every kit renders.
 */
import {
  type ColumnMetadata,
  type DisplayValue,
  type ExportContext as CoreExportContext,
  type ExportCsvOptions,
  type SummaryRowFn,
  type TableLabels,
  type TableSource,
} from "@adapttable/core";
import {
  chromeFeatureNotices,
  createExportController,
  exportButtonLabel,
  type ExportHandlerState,
  exportPageOnly,
  type ExportRunHandler,
  type FeatureHostState,
  resolveExportAnnouncement,
  resolveExportDisabledReason,
  resolveExportProgressState,
  summaryExportValues,
} from "@adapttable/core/binding";
import {
  makeExportCsvHandler,
  resolveExportCsv,
} from "@adapttable/core/export";
import {
  assertInInjectionContext,
  computed,
  DestroyRef,
  inject,
  Injector,
  type Signal,
  untracked,
} from "@angular/core";

import { fromStore, type MaybeSignal, readMaybe } from "../store";

/** The export view, accepting the same summary mapper as an Angular table. @public */
export type ExportContext<TRow> = Omit<
  CoreExportContext<TRow>,
  "summaryRow"
> & {
  /** The host's summary; core drops values that a file cannot represent. */
  readonly summaryRow?: SummaryRowFn<TRow>;
  /** The id a selection holds a row by, when it is not the row's own key. */
  readonly getSelectionId?: (row: TRow) => string;
};

/**
 * The selected rows by their own keys, which is what an export looks them up
 * by: the rows of the filtered set and, in a tree, the rows nested in them.
 */
function selectedRowKeys<TRow>(
  rows: readonly TRow[],
  context: ExportContext<TRow>
): ReadonlySet<string> | undefined {
  const { selectedIds, getSelectionId, getRowId, tree } = context;
  if (!selectedIds || !getSelectionId || !getRowId) return selectedIds;
  const keys = new Set<string>();
  const seen = new Set<TRow>();
  const collect = (level: readonly TRow[]): void => {
    for (const row of level) {
      if (seen.has(row)) continue;
      seen.add(row);
      if (selectedIds.has(getSelectionId(row))) keys.add(getRowId(row));
      collect(tree?.getChildren?.(row) ?? []);
    }
  };
  collect(rows);
  return keys;
}

/** Normalize the binding's renderable summaries through core's export policy. */
function coreContext<TRow>(
  context: ExportContext<TRow> | undefined,
  source: TableSource<TRow>
): CoreExportContext<TRow> | undefined {
  if (!context) return undefined;
  const { summaryRow, ...view } = context;
  return {
    ...view,
    selectedIds: selectedRowKeys(
      source.allFilteredRows ?? source.rows,
      context
    ),
    summaryRow: summaryRow
      ? (rows) => {
          // Core has removed functions, symbols and non-value objects. Every remaining
          // value is a primitive or valid Date, both members of DisplayValue.
          return (summaryExportValues(summaryRow(rows)) ?? {}) as Partial<
            Record<string, DisplayValue>
          >;
        }
      : undefined,
  };
}

/**
 * Options for `injectExportHandler`.
 *
 * @public
 */
export interface ExportCsvHandlerOptions<TRow> {
  /**
   * The export configuration, from `exportCsv(...)`, `exportXlsx(...)` or
   * `exportPdf(...)`. A signal may give a new one: a run goes on, and the next
   * follows the new one.
   */
  readonly exportCsv: MaybeSignal<boolean | ExportCsvOptions<TRow>>;
  /** The table's source. */
  readonly source: Signal<TableSource<TRow>>;
  /** The columns the export writes, in order. */
  readonly columns: Signal<readonly ColumnMetadata<TRow>[]>;
  /** Current selection, range, hidden columns and structured view. Read when an export starts. */
  readonly context?: Signal<ExportContext<TRow> | undefined>;
  /** Resolved labels. */
  readonly labels: Signal<Required<TableLabels>>;
  /** The table's feature host, for writers features register. */
  readonly featureHost?: FeatureHostState;
  /** The injector to run in. Omit inside an injection context. */
  readonly injector?: Injector;
}

/**
 * One export run: the button's handler, whether it is busy, what it
 * announces and its label. CSV, XLSX and PDF share it; the writer's
 * extension is the caption.
 *
 * @param options - See {@link ExportCsvHandlerOptions}.
 * @returns The state a toolbar's Export button reads.
 *
 * @public
 */
export function injectExportHandler<TRow>(
  options: ExportCsvHandlerOptions<TRow>
): Signal<ExportHandlerState> {
  if (!options.injector) assertInInjectionContext(injectExportHandler);
  const injector = options.injector ?? inject(Injector);
  const declared = computed(() => readMaybe(options.exportCsv));
  const resolved = computed(() =>
    resolveExportCsv(declared(), options.featureHost)
  );
  const serverBuilt = computed(
    () => resolved()?.scope === "all" && resolved()?.onExportAll !== undefined
  );
  // Built at click time, so the export writes the rows and columns on
  // screen then.
  const handler: ExportRunHandler = (controls) => {
    const source = options.source();
    return makeExportCsvHandler(
      declared(),
      source,
      options.columns(),
      coreContext(options.context?.(), source),
      options.featureHost
    )?.(controls);
  };
  const pageOnly = computed(() =>
    exportPageOnly(
      chromeFeatureNotices({
        options: { exportCsv: declared() },
        source: options.source(),
        groupByKeys: [],
        rowReorderRequested: false,
        nestedArmed: false,
        hasEditableColumn: false,
        labels: options.labels(),
      })
    )
  );
  const configuration = () => ({
    handler: resolved() ? handler : undefined,
    pageOnly: pageOnly(),
    serverBuilt: serverBuilt(),
  });
  const controller = createExportController(untracked(configuration));
  injector.get(DestroyRef).onDestroy(controller.connect());
  const snapshot = fromStore(controller, { injector });
  const start = (): void => {
    controller.configure(untracked(configuration));
    controller.start();
  };
  return computed(() => {
    const { status, progress, message, error, downloadUrl, run } = snapshot();
    const labels = options.labels();
    return {
      onExportCsv: resolved() ? start : undefined,
      exportBusy: status === "busy",
      exportStatus: status,
      exportAnnouncement: resolveExportAnnouncement({
        status,
        run,
        labels,
        progress,
        serverBuilt: serverBuilt(),
      }),
      exportProgressState: resolveExportProgressState({
        serverBuilt: serverBuilt(),
        status,
        progress,
        message,
        error,
        downloadUrl,
        cancel: controller.cancel,
        retry: start,
        dismiss: controller.dismiss,
      }),
      exportLabel: exportButtonLabel(
        labels,
        resolved()?.writer?.extension ?? "csv"
      ),
      exportDisabled: pageOnly(),
      exportDisabledReason: resolveExportDisabledReason(labels, pageOnly()),
    };
  });
}

/**
 * CSV export of the current view. `injectExportHandler` is the run.
 *
 * @param options - See {@link ExportCsvHandlerOptions}.
 * @returns The state a toolbar's Export button reads.
 *
 * @public
 */
export function injectExportCsv<TRow>(
  options: ExportCsvHandlerOptions<TRow>
): Signal<ExportHandlerState> {
  return injectExportHandler(options);
}
