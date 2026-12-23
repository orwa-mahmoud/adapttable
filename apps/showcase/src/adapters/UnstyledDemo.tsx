import type { ColumnLayoutState } from "@adapttable/core";
import type { ColumnDef, FeatureProps } from "@adapttable/react";
import type {} from "@adapttable/unstyled";
import { groupingPanel as groupingPanel_ } from "@adapttable/unstyled/grouping-panel";

import { type Locale, type Person } from "../data";
import {
  type DataMode,
  type Density,
  type Failure,
  type FiltersUi,
  type PageMode,
} from "../Demo";
import type { MobileDataState } from "../shared/mobileScenario";
import { tailwindClassNames } from "./tailwindClassNames";
import { UnstyledLike } from "./UnstyledLike";

export function UnstyledDemo({
  mode,
  locale,
  pageMode,
  urlKey,
  density,
  filtersUi,
  animate,
  grouping,
  tree,
  nested,
  rowMode,
  batch,
  rowMutations,
  rowReorder,
  rowPinning,
  pinnedSummaryRows,
  summaryRow,
  cellSpan,
  extraRows,
  rowStyle,
  highlight,
  failure,
  dataState,
  onRowActivate,
  onRecover,
  customCard,
  realtime,
  editing,
  cellNavigation,
  columnSelectionCheckbox,
  headerFilters,
  filterFields,
  columnGroups,
  sparkline,
  formulaColumns,
  derivedFields,
  editorShowcase,
  exportCsv,
  columnMenu,
  filterControls,
  bulkActions,
  rowSelection,
  statusBar,
  contextMenu,
  densityChooser,
  onDensityChange,
  fullscreen,
  commandPalette,
  onPrint,
  printButton,
  undoRedoButtons,
  sidePanel,
  wide,
  defaultColumnLayout,
  forceMobile,
  maxHeight,
  focused,
}: Readonly<{
  mode: DataMode;
  locale: Locale;
  pageMode?: PageMode;
  urlKey?: string;
  density?: Density;
  filtersUi?: FiltersUi;
  animate?: boolean;
  grouping?: boolean;
  tree?: boolean;
  nested?: boolean;
  rowMode?: boolean;
  batch?: boolean;
  rowMutations?: boolean;
  rowReorder?: boolean;
  rowPinning?: boolean;
  pinnedSummaryRows?: boolean;
  summaryRow?: boolean;
  cellSpan?: boolean;
  extraRows?: boolean;
  rowStyle?: boolean;
  highlight?: boolean;
  failure?: Failure;
  /** Which data state the table shows. */
  dataState?: MobileDataState;
  /** The host callback when a row or card is activated. */
  onRowActivate?: (row: Person) => void;
  onRecover?: () => void;
  customCard?: boolean;
  realtime?: boolean;
  editing?: boolean;
  cellNavigation?: boolean;
  columnSelectionCheckbox?: boolean;
  headerFilters?: boolean;
  filterFields?: boolean;
  columnGroups?: boolean;
  sparkline?: boolean;
  /** Columns built from user-typed formulas, appended after the declared set. */
  formulaColumns?: readonly ColumnDef<Person>[];
  /** Write the id-derived fields onto the rows, so a formula can read them. */
  derivedFields?: boolean;
  editorShowcase?: boolean;
  /** The toolbar Export button's configuration. */
  exportCsv?: NonNullable<FeatureProps<Person>["exportCsv"]>;
  columnMenu?: boolean;
  filterControls?: boolean;
  bulkActions?: boolean;
  /** Row selection with no bulk bar. */
  rowSelection?: boolean;
  statusBar?: boolean;
  contextMenu?: boolean;
  densityChooser?: boolean;
  onDensityChange?: (next: "comfortable" | "compact") => void;
  fullscreen?: boolean;
  commandPalette?: boolean;
  onPrint?: () => void;
  printButton?: boolean;
  undoRedoButtons?: boolean;
  sidePanel?: NonNullable<FeatureProps<Person>["sidePanel"]>;
  wide?: boolean;
  defaultColumnLayout?: Partial<ColumnLayoutState>;
  forceMobile?: boolean;
  maxHeight?: number;
  focused?: boolean;
}>) {
  return (
    <UnstyledLike
      mode={mode}
      locale={locale}
      groupingPanelFactory={groupingPanel_}
      pageMode={pageMode}
      urlKey={urlKey}
      density={density}
      filtersUi={filtersUi}
      animate={animate}
      grouping={grouping}
      tree={tree}
      nested={nested}
      rowMode={rowMode}
      batch={batch}
      rowMutations={rowMutations}
      rowReorder={rowReorder}
      rowPinning={rowPinning}
      pinnedSummaryRows={pinnedSummaryRows}
      summaryRow={summaryRow}
      cellSpan={cellSpan}
      extraRows={extraRows}
      rowStyle={rowStyle}
      highlight={highlight}
      failure={failure}
      dataState={dataState}
      onRowActivate={onRowActivate}
      onRecover={onRecover}
      customCard={customCard}
      realtime={realtime}
      editing={editing}
      cellNavigation={cellNavigation ?? editing}
      columnSelectionCheckbox={columnSelectionCheckbox}
      statusBar={statusBar}
      contextMenu={contextMenu}
      densityChooser={densityChooser}
      onDensityChange={onDensityChange}
      fullscreen={fullscreen}
      commandPalette={commandPalette}
      onPrint={onPrint}
      printButton={printButton}
      undoRedoButtons={undoRedoButtons}
      sidePanel={sidePanel}
      headerFilters={headerFilters}
      filterFields={filterFields}
      columnGroups={columnGroups}
      sparkline={sparkline}
      formulaColumns={formulaColumns}
      derivedFields={derivedFields}
      editorShowcase={editorShowcase}
      exportCsv={exportCsv}
      columnMenu={columnMenu}
      filterControls={filterControls}
      bulkActions={bulkActions}
      rowSelection={rowSelection}
      wide={wide}
      defaultColumnLayout={defaultColumnLayout}
      forceMobile={forceMobile}
      maxHeight={maxHeight}
      focused={focused}
      classNames={tailwindClassNames}
    />
  );
}
