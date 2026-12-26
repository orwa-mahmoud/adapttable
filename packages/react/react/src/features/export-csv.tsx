/**
 * CSV export — `@adapttable/<kit>/export`.
 *
 * The factory, the writer and the single-flight hook live together, so a
 * table that never imports it never carries export. The hook mounts in-tree
 * as its live stage.
 */

import { type ExportCsvOptions } from "@adapttable/core";
import {
  coreExportCsv,
  exportPageOnly,
  liveStageKey,
  sourceWindowStart,
} from "@adapttable/core/binding";
import {
  makeExportCsvHandler,
  resolveExportCsv,
} from "@adapttable/core/export";
import type { ReactNode } from "react";

import { drawnColumns } from "../chrome/drawnColumns";
import { useExportHandler } from "../export/useExportHandler";
import { useDrawnSource, useEveryEntry } from "./drawnRows";
import { FEATURE_NOTICES_RENDER } from "./featureNotices";
import { FeatureStateScope } from "./featureState";
import type { LiveStageProps } from "./liveStage";
import { slotRender } from "./providers";
import { type ExportLiveSlotProps } from "./slotKeys";
import { EXPORT_STATE } from "./stateKeys";
import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "./tableFeature";

/** Export's live stage: reads the grid's range, writes the export control. */
const EXPORT_STAGE = liveStageKey<LiveStageProps<unknown>>("export", {
  reads: ["gridFocus"],
  writes: "exportHandler",
});

/**
 * The slot's render: scope the export handler, then render the rest of the
 * stage with it.
 */
function renderWithExport<TRow>(
  live: LiveStageProps<TRow>["live"],
  children: LiveStageProps<TRow>["children"]
): ExportLiveSlotProps<TRow>["children"] {
  return function renderExportStage(exportHandler) {
    return (
      <FeatureStateScope stateKey={EXPORT_STATE} value={exportHandler}>
        {children({ ...live, exportHandler })}
      </FeatureStateScope>
    );
  };
}

/** Build the export's inputs from the shell and hand them to its slot. */
function ExportStage<TRow>({
  shell,
  live,
  children,
}: LiveStageProps<TRow>): ReactNode {
  const props = shell.chromeProps;
  const chrome = shell.chrome;
  const drawn = useDrawnSource(shell);
  const { grouping, tree } = useEveryEntry(shell.tableProps);
  const exportProps = {
    exportCsv: props.exportCsv,
    // A selected range counts rows as they are drawn.
    source:
      resolveExportCsv(props.exportCsv, shell.featureHost)?.scope === "range"
        ? drawn
        : chrome.source,
    columns: chrome.columnLayout.visibleColumns,
    context: {
      selectedIds: chrome.table.selection?.selectedIds,
      getRowId: chrome.getRowId,
      allColumns: chrome.allColumns,
      range: live.gridFocus.range,
      rangeColumns: drawnColumns(chrome),
      firstRowIndex: sourceWindowStart(chrome.source),
      getCellSpan: props.getCellSpan,
      grouping,
      tree,
      groupTotal: shell.labels.groupTotal,
      summaryRow: props.summaryRow,
    },
    featureHost: shell.featureHost,
    labels: shell.labels,
    pageOnly: exportPageOnly(chrome.featureNotices),
    children: renderWithExport(live, children),
  } satisfies ExportLiveSlotProps<TRow>;
  return <LiveExport {...exportProps} />;
}

function LiveExport<TRow>({
  exportCsv,
  source,
  columns,
  context,
  featureHost,
  labels,
  pageOnly,
  children,
}: ExportLiveSlotProps<TRow>): ReactNode {
  const handler = makeExportCsvHandler(
    exportCsv,
    source,
    columns,
    context,
    featureHost
  );
  const options = resolveExportCsv(exportCsv, featureHost);
  const format = options?.writer?.extension;
  const serverBuilt =
    options?.scope === "all" && options.onExportAll !== undefined;
  const exportHandler = useExportHandler(
    handler,
    labels,
    format,
    pageOnly,
    serverBuilt
  );
  return children(exportHandler);
}

/**
 * What an export can be told that says nothing about the row type.
 *
 * With only these, `exportCsv` fits any table, written inside it or kept in a
 * constant of its own.
 *
 * @public
 */
export interface StaticExportCsvOptions extends Omit<
  ExportCsvOptions,
  "onBeforeExport" | "onAfterExport" | "request" | "fetchAll"
> {
  /** Reads the rows, so it belongs to `ExportCsvOptions`. */
  readonly onBeforeExport?: never;
  /** Reads the rows, so it belongs to `ExportCsvOptions`. */
  readonly onAfterExport?: never;
  /** Reads the rows, so it belongs to `ExportCsvOptions`. */
  readonly request?: never;
  /** Reads the rows, so it belongs to `ExportCsvOptions`. */
  readonly fetchAll?: never;
}

const DRAWS = [
  /* @__PURE__ */ slotRender(EXPORT_STAGE, (props) => (
    <ExportStage {...props} />
  )),
  FEATURE_NOTICES_RENDER,
];

/** The row is the table's own when the feature is written inside it. @public */
export function exportCsv<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Add CSV export of the current view, with options that name no row.
 *
 * @public
 */
export function exportCsv(
  options?: boolean | StaticExportCsvOptions
): StaticTableFeature;
/**
 * Add CSV export of the current view.
 *
 * @public
 */
export function exportCsv<TRow>(
  options?: boolean | ExportCsvOptions<TRow>
): TableFeature<TRow>;
export function exportCsv<TRow>(
  options: boolean | ExportCsvOptions<TRow> = true
): TableFeature<TRow> {
  return {
    ...coreExportCsv<TRow>(options),
    renders: DRAWS,
  };
}
