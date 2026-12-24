/**
 * Mount the chrome-body hooks in-tree, never in the parent shell.
 *
 * The virtualize feature fills `CHROME_BODY` with a child that calls
 * TanStack. Any other table mounts a body that never imports it; for a kit
 * that says it draws a window of the rows, that body asks for the window once
 * the rows are many. First paint already knows which child to mount — features
 * are static — so SSR and hydration see the same tree.
 */

import type { EditHistoryState, GroupingPanelState } from "@adapttable/core";
import { overlayChromeExtras } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import type { TableChrome } from "../chrome/tableChromeContract";
import type { ComposedTableProps } from "../props";
import type { DataTableShellChromeProps } from "../shell/shellContract";
import { TableStoreContext } from "../state/tableStoreContext";
import {
  type DataTableShellResult,
  finishDataTableShell,
} from "../useDataTableShell";
import { AutoWindowBody } from "../virtual/AutoWindowBody";
import type { ChromeBodyData } from "../virtual/chromeBodyShared";
import { usePlainChromeBodyData } from "../virtual/usePlainChromeBodyData";
import { ChromeExtrasGate } from "./chromeExtrasGate";
import { rememberFeatureHost } from "./featureHost";
import { FeatureStateScope, useFeatureState } from "./featureState";
import { FeatureSlot, useFeatureSlotFilled } from "./providers";
import { ShellLiveGate } from "./shellLiveGate";
import { disabledHistory } from "./shellLiveStubs";
import { CHROME_BODY, type ChromeBodySlotProps } from "./slotKeys";
import {
  COLUMN_SIZING_STATE,
  EDIT_HISTORY_STATE,
  EDITING_STATE,
  GROUPING_PANEL_VIEW_STATE,
  GROUPING_STATE,
  ROW_ACTIONS_STATE,
  ROW_DETAIL_STATE,
  ROW_PINNING_STATE,
  TABLE_PROPS_STATE,
  TREE_STATE,
} from "./stateKeys";

/**
 * Resolve chrome-body data, then finish the table.
 *
 * @public
 */
export function ChromeBodyGate<TRow>({
  chrome,
  props,
  windowsLongLists = false,
  children,
}: {
  readonly chrome: TableChrome<TRow>;
  readonly props: ComposedTableProps<TRow>;
  /** The kit draws a window of the rows; see `KitTable.windowsLongLists`. */
  readonly windowsLongLists?: boolean;
  readonly children: (body: ChromeBodyData<TRow>) => ReactNode;
}): ReactNode {
  const filled = useFeatureSlotFilled(CHROME_BODY);
  if (filled) {
    const slotProps = {
      chrome,
      props,
      children,
    } satisfies ChromeBodySlotProps<TRow>;
    return <FeatureSlot slot={CHROME_BODY} props={slotProps} />;
  }
  const Body = windowsLongLists ? AutoWindowBody : PlainChromeBody;
  return (
    <Body chrome={chrome} props={props}>
      {children}
    </Body>
  );
}

function PlainChromeBody<TRow>({
  chrome,
  props,
  children,
}: {
  readonly chrome: TableChrome<TRow>;
  readonly props: ComposedTableProps<TRow>;
  readonly children: (body: ChromeBodyData<TRow>) => ReactNode;
}): ReactNode {
  const body = usePlainChromeBodyData(chrome, props);
  return children(body);
}

/** The grouping panel the grouping stage published, onto the table's props. */
function withGroupingPanel<TRow>(
  shell: DataTableShellResult<TRow>,
  panel: GroupingPanelState | undefined
): DataTableShellResult<TRow> {
  if (!panel) return shell;
  return {
    ...shell,
    tableProps: { ...shell.tableProps, groupingPanel: panel },
  };
}

/**
 * Finish a shell with the chrome stages, the in-tree chrome-body path, and
 * the live stages.
 *
 * A mock that already wrote `tableProps.rowEntries` sets
 * `skipChromeBody` so this does not overwrite the injected window.
 * The chrome and live stages still run — those mocks still need real
 * interaction state when the matching feature is composed.
 *
 * @public
 */
export function DataTableShellView<TRow>({
  shell,
  windowsLongLists,
  children,
}: {
  readonly shell: DataTableShellResult<TRow>;
  /** The kit draws a window of the rows; see `KitTable.windowsLongLists`. */
  readonly windowsLongLists?: boolean;
  readonly children: (view: DataTableShellResult<TRow>) => ReactNode;
}): ReactNode {
  return (
    <TableStoreContext.Provider value={shell.tableStore}>
      <ChromeExtrasGate chrome={shell.chrome} props={shell.chromeProps}>
        {(chrome, chromeProps) => (
          <StagedShell
            shell={shell}
            chrome={chrome}
            chromeProps={chromeProps}
            windowsLongLists={windowsLongLists}
          >
            {children}
          </StagedShell>
        )}
      </ChromeExtrasGate>
    </TableStoreContext.Provider>
  );
}

/**
 * The shell after the chrome stages: reads what the stages published and
 * finishes the body and the live stages from it.
 */
function StagedShell<TRow>({
  shell,
  chrome,
  chromeProps,
  windowsLongLists,
  children,
}: {
  readonly shell: DataTableShellResult<TRow>;
  readonly chrome: TableChrome<TRow>;
  readonly chromeProps: DataTableShellResult<TRow>["chromeProps"];
  readonly windowsLongLists: boolean | undefined;
  readonly children: (view: DataTableShellResult<TRow>) => ReactNode;
}): ReactNode {
  const editing = useFeatureState(EDITING_STATE);
  const detail = useFeatureState(ROW_DETAIL_STATE);
  const rowPinning = useFeatureState(ROW_PINNING_STATE);
  const actions = useFeatureState(ROW_ACTIONS_STATE);
  const grouping = useFeatureState(GROUPING_STATE);
  const tree = useFeatureState(TREE_STATE);
  const sizing = useFeatureState(COLUMN_SIZING_STATE);
  const editHistory = useFeatureState(EDIT_HISTORY_STATE) as
    EditHistoryState<TRow> | undefined;
  // The stages may wrap the commit channels (edit history); the body
  // and the live stages read the wrapped ones.
  rememberFeatureHost(chromeProps, shell.featureHost);
  const staged = {
    ...shell,
    chromeProps,
    editHistory: editHistory ?? disabledHistory(),
  };
  const withExtras = withGroupingPanel(
    overlayChromeExtras(staged, chrome, {
      editing,
      detail,
      rowPinning,
      grouping,
      tree,
      autoSizeColumns: sizing?.autoSizeColumns,
      autoSizeColumn: sizing?.autoSizeColumn,
      rowActions: actions?.rowActions,
      rowMutations: actions?.rowMutations,
      hasRowActions: actions?.hasRowActions,
    }),
    useFeatureState(GROUPING_PANEL_VIEW_STATE)
  );
  const afterBody = (view: DataTableShellResult<TRow>) => (
    <FeatureStateScope
      stateKey={TABLE_PROPS_STATE}
      value={view.chromeProps as DataTableShellChromeProps<unknown>}
    >
      <ShellLiveGate shell={view}>{children}</ShellLiveGate>
    </FeatureStateScope>
  );
  if (shell.skipChromeBody === true) {
    return afterBody(withExtras);
  }
  return (
    <ChromeBodyGate
      chrome={chrome}
      props={withExtras.chromeProps}
      windowsLongLists={windowsLongLists}
    >
      {(body) => afterBody(finishDataTableShell(withExtras, body))}
    </ChromeBodyGate>
  );
}
