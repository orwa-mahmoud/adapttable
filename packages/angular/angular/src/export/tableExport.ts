/**
 * Runs an export over a table: the rows, the columns and the view a file is
 * written from. The export features bring it with the export, so a table
 * without one never loads it.
 */
import type {
  CellRange,
  ExportCsvOptions,
  GetCellSpan,
  SummaryRowFn,
} from "@adapttable/core";
import { computed, type Injector, type Signal } from "@angular/core";

import type { DataTable } from "../dataTable";
import type { ExportContext, injectExportCsv } from "./exportHandler";

/**
 * What a table hands its export.
 *
 * @public
 */
export interface TableExportInput<TRow> {
  readonly table: Pick<
    DataTable<TRow>,
    | "source"
    | "layout"
    | "columns"
    | "allColumns"
    | "windowStart"
    | "labels"
    | "featureHost"
  >;
  /** Reads the composed options as they are now. */
  readonly live: Signal<Readonly<Record<string, unknown>>>;
  /** The options that outlast a declaration. */
  readonly lasting: Readonly<Record<string, unknown>>;
  /** The rows in the order they are drawn. */
  readonly drawnRows: Signal<readonly TRow[]>;
  readonly rowKey: Signal<(row: TRow) => string>;
  readonly selection:
    { readonly selectedIds: Signal<ReadonlySet<string>> } | undefined;
  readonly grid: { readonly range: Signal<CellRange | null> } | undefined;
  readonly grouping: Signal<ExportContext<TRow>["grouping"]> | undefined;
  readonly tree: Signal<ExportContext<TRow>["tree"]> | undefined;
  readonly summaryRow: Signal<SummaryRowFn<TRow> | undefined>;
  readonly injector: Injector;
}

/**
 * Join an export to a table. The export features file it.
 *
 * @param code - The composed export.
 * @param input - See {@link TableExportInput}.
 * @returns The state the Export button reads.
 *
 * @public
 */
export function tableExport<TRow>(
  code: typeof injectExportCsv,
  input: TableExportInput<TRow>
): ReturnType<typeof injectExportCsv> {
  const { table, live, lasting, selection, grid } = input;
  const option = computed(
    () => (live().exportCsv ?? false) as boolean | ExportCsvOptions<TRow>
  );
  const { getChildren, getParentId } = lasting as {
    readonly getChildren?: (row: TRow) => readonly TRow[] | undefined;
    readonly getParentId?: (row: TRow) => string | null | undefined;
  };
  const context = computed((): ExportContext<TRow> => {
    const tree = input.tree?.();
    return {
      selectedIds: selection?.selectedIds(),
      getRowId: (row) => input.rowKey()(row),
      getSelectionId: live().selectionGetId as
        ((row: TRow) => string) | undefined,
      allColumns: table.allColumns(),
      range: grid?.range(),
      rangeColumns: table.columns(),
      firstRowIndex: table.windowStart(),
      getCellSpan: lasting.getCellSpan as GetCellSpan<TRow> | undefined,
      grouping: input.grouping?.(),
      tree: tree && {
        ...tree,
        ...(getChildren ? { getChildren } : {}),
        ...(getParentId
          ? { getParentId: (row: TRow) => getParentId(row) ?? undefined }
          : {}),
      },
      groupTotal: table.labels().groupTotal,
      summaryRow: input.summaryRow(),
    };
  });
  return code<TRow>({
    exportCsv: option,
    // A range names its rows by their place on screen.
    source: computed(() => {
      const current = option();
      return typeof current === "object" && current.scope === "range"
        ? { ...table.source(), rows: input.drawnRows() }
        : table.source();
    }),
    // Columns hidden for this device stay in the file.
    columns: computed(() => table.layout().visibleColumns),
    context,
    labels: table.labels,
    get featureHost() {
      return table.featureHost;
    },
    injector: input.injector,
  });
}
