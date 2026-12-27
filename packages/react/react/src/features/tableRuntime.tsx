/**
 * The table runtime: the live table, for a provider above it. It keeps the
 * neutral table and projects the finished chrome and the live controls into
 * the view `useTableRuntime()` reads.
 *
 * A feature that reads the runtime brings it in its `renders`; a table whose
 * features read none builds none.
 */
import {
  publishShellOverlay,
  type ShellOperationInput,
  TableRuntimePublisher,
  type TableRuntimeView,
  withShellOperations,
} from "@adapttable/core/binding";
import { type ReactNode, useState } from "react";

import type { EditableCellEditing } from "../editing/editableCellController";
import type { DataTableShellResult } from "../useDataTableShell";
import type { ShellLive } from "./liveStage";
import {
  type FeatureRender,
  FeatureStateScope,
  PublishTableRuntime,
  slotRender,
  type TableRuntimeReader,
  useCurrentTableRuntimeReader,
  useFeatureState,
  usePublishTableRuntime,
} from "./providers";
import {
  COLUMN_SIZING_STATE,
  EDITING_STATE,
  GROUPING_STATE,
  type GroupingState,
  ROW_PINNING_STATE,
  TREE_STATE,
  type TreeState,
} from "./stateKeys";
import {
  LIVE_RUNTIME_STATE,
  type LiveRuntimeProps,
  TABLE_RUNTIME,
  type TableRuntimeDraw,
  type TableRuntimeProps,
} from "./tableRuntimeSlot";

/** Publishes the finished chrome, once every stage ran. */
function TableRuntimeScope<TRow>({
  chrome,
  props,
  children,
}: TableRuntimeProps<TRow>): ReactNode {
  // One publisher per table: it keeps the neutral table, and hands it a
  // binding that reads the latest published view.
  const [publisher] = useState(() => new TableRuntimePublisher<TRow>());
  const editing = useFeatureState(EDITING_STATE) as
    EditableCellEditing<TRow> | undefined;
  const rowPinning = useFeatureState(ROW_PINNING_STATE);
  const grouping = useFeatureState(GROUPING_STATE) as
    GroupingState<TRow> | undefined;
  const tree = useFeatureState(TREE_STATE) as TreeState<TRow> | undefined;
  const columnLayoutLive = useFeatureState(COLUMN_SIZING_STATE) !== undefined;
  publisher.stage(
    chrome,
    { rowActions: props.rowActions, bulkActions: props.bulkActions },
    {
      filterDefs: props.filterDefs,
      filterRegistry: props.filterRegistry,
      editing,
      rowPinning,
      grouping,
      tree,
      columnLayoutLive,
    }
  );
  const labels = chrome.table.labels;
  return (
    <PublishTableRuntime<TRow>
      reader={{
        rows: () => publisher.visibleRows(),
        labels: () => labels,
        view: () => publisher.view(),
      }}
    >
      <FeatureStateScope stateKey={LIVE_RUNTIME_STATE} value={LiveRuntime}>
        {children}
      </FeatureStateScope>
    </PublishTableRuntime>
  );
}

/**
 * Projects the live controllers onto the runtime after the stages that own
 * them have run. The chrome's view is built already.
 */
function LiveRuntime<TRow>({
  shell,
  live,
  children,
}: LiveRuntimeProps<TRow>): ReactNode {
  const input = liveShellOperations(shell, live);
  publishShellOverlay(shell.chrome, input);
  const prior = useCurrentTableRuntimeReader<TRow>();
  usePublishTableRuntime(withLiveOperations(prior, input));
  return children;
}

/**
 * The chrome's reader with the live operations over its view. The view is
 * layered on its first read, never during render.
 */
function withLiveOperations<TRow>(
  prior: TableRuntimeReader<TRow>,
  input: ShellOperationInput<TRow>
): TableRuntimeReader<TRow> {
  let projected: TableRuntimeView<TRow> | undefined | null = null;
  return {
    rows: () => prior.rows(),
    labels: () => prior.labels(),
    view: () => {
      if (projected === null) {
        const current = prior.view?.();
        projected = current ? withShellOperations(current, input) : undefined;
      }
      return projected;
    },
  };
}

/** Armed shell operations from the controllers this gate just ran. */
function liveShellOperations<TRow>(
  shell: DataTableShellResult<TRow>,
  live: ShellLive<TRow>
): ShellOperationInput<TRow> {
  const props = shell.chromeProps;
  const host = shell.featureHost;
  const commands = host?.commands ?? [];
  const palette = props.commandPalette;
  const paletteArmed =
    palette !== false && (palette !== undefined || commands.length > 0);
  const onPrint = props.onPrint;
  return {
    find: live.find,
    fullscreen: live.fullscreen,
    density:
      props.densityChooser === true
        ? { density: props.density, onDensityChange: props.onDensityChange }
        : undefined,
    contextMenu: props.contextMenu
      ? { items: host?.contextMenuItems ?? [] }
      : undefined,
    commandPalette: paletteArmed ? { commands } : undefined,
    print: props.printButton === true && onPrint ? { onPrint } : undefined,
  };
}

/**
 * What a feature that calls `useTableRuntime()` adds to its `renders`. It
 * builds the live table the hook reads; several features may bring it.
 *
 * ```tsx
 * const audit: StaticTableFeature = {
 *   id: "audit",
 *   provider: { Provider: AuditProvider },
 *   renders: [TABLE_RUNTIME_RENDER],
 * };
 * ```
 *
 * @public
 */
export const TABLE_RUNTIME_RENDER: FeatureRender<never> =
  /* @__PURE__ */ slotRender<TableRuntimeDraw>(TABLE_RUNTIME, (props) => (
    <TableRuntimeScope {...props} />
  ));
