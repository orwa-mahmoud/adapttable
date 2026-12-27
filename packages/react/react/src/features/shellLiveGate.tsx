import {
  finishShellLive,
  gridRowCount,
  type LiveStage,
  type LiveStageDependencies,
  orderLiveStages,
  sourceWindowStart,
} from "@adapttable/core/binding";
/**
 * Mount shell interaction hooks in-tree: the live stages the composed
 * features bring.
 *
 * Each live value starts inert; a composed feature's stage replaces the one
 * it writes, so the lean table never imports those hooks. Enter-to-edit and batch recording live in
 * the cell-navigation and editing entries; this file only forwards the host
 * callbacks when those slots are empty.
 */
import { type ReactNode, useMemo } from "react";

import { drawnColumns } from "../chrome/drawnColumns";
import type { DataTableShellResult } from "../useDataTableShell";
import { useDrawnSource } from "./drawnRows";
import type { LiveStageProps, ShellLive } from "./liveStage";
import { useFeatureState, useLiveStages } from "./providers";
import {
  DISABLED_EXPORT,
  DISABLED_FIND,
  DISABLED_FULLSCREEN,
  disabledGridFocus,
  windowedTableAria,
} from "./shellLiveStubs";
import { LIVE_RUNTIME_STATE } from "./tableRuntimeSlot";

type StageProps<TRow> = LiveStageProps<TRow>;

/** Where the rendered slice begins in the dataset. */
function windowStartOf<TRow>(shell: DataTableShellResult<TRow>): number {
  return sourceWindowStart(shell.chrome.source);
}

/** A stage the base still mounts itself, with what it reads and writes. */
function baseStage(
  id: string,
  stage: LiveStageDependencies,
  render: (props: StageProps<never>) => ReactNode
): LiveStage<ReactNode> {
  return { id, stage, render };
}

/**
 * The stages to walk: the composed ones in dependency order, with the base's
 * own grid attributes when no stage writes the grid.
 */
export function liveStageWalk(
  composed: readonly LiveStage<ReactNode>[]
): readonly LiveStage<ReactNode>[] {
  const gridWritten = composed.some(
    ({ stage }) => stage.writes === "gridFocus"
  );
  return gridWritten
    ? composed
    : orderLiveStages([...composed, PLAIN_GRID_STAGE]);
}

/** One link of the chain: run this stage, then hand the rest what it grew. */
function LiveChain<TRow>({
  stages,
  index,
  shell,
  live,
  children,
}: StageProps<TRow> & {
  readonly stages: readonly LiveStage<ReactNode>[];
  readonly index: number;
}): ReactNode {
  const stage = stages[index];
  if (stage === undefined) return children(live);
  const run = stage.render as (props: StageProps<TRow>) => ReactNode;
  return run({
    shell,
    live,
    children: (grown) => (
      <LiveChain stages={stages} index={index + 1} shell={shell} live={grown}>
        {children}
      </LiveChain>
    ),
  });
}

/**
 * The grid without the keyboard-grid feature still names its real size:
 * assistive tech can only count the slice in the DOM.
 */
function PlainGridFocus<TRow>({
  shell,
  live,
  children,
}: StageProps<TRow>): ReactNode {
  const chrome = shell.chrome;
  const pinned = chrome.pinnedRows;
  const firstRowIndex = windowStartOf(shell);
  const source = useDrawnSource(shell);
  const rowCount = gridRowCount(source, pinned);
  const rowsLength =
    (pinned?.top?.length ?? 0) +
    source.rows.length +
    (pinned?.bottom?.length ?? 0);
  const columnsLength = drawnColumns(chrome).length;
  const columnsWindowed = shell.tableProps.columnWindow.enabled;
  const { rowWindowed } = shell.tableProps;
  const windowedAria = useMemo(
    () =>
      windowedTableAria({
        rowCount,
        rowsLength,
        rowWindowed,
        columnsLength,
        columnsWindowed,
        firstRowIndex,
      }),
    [
      rowCount,
      rowsLength,
      rowWindowed,
      columnsLength,
      columnsWindowed,
      firstRowIndex,
    ]
  );
  return children({ ...live, gridFocus: windowedAria });
}

const PLAIN_GRID_STAGE = baseStage(
  "grid-attributes",
  { reads: [], writes: "gridFocus" },
  PlainGridFocus
);

/**
 * Overlay find, grid focus, export and fullscreen onto a finished shell.
 *
 * Edit history ran earlier, as a chrome stage.
 *
 * @public
 */
export function ShellLiveGate<TRow>({
  shell,
  children,
}: {
  readonly shell: DataTableShellResult<TRow>;
  readonly children: (view: DataTableShellResult<TRow>) => ReactNode;
}): ReactNode {
  const composed = useLiveStages();
  const PublishLive = useFeatureState(LIVE_RUNTIME_STATE);
  const stages = useMemo(() => liveStageWalk(composed), [composed]);
  const idle: ShellLive<TRow> = {
    find: DISABLED_FIND,
    gridFocus: disabledGridFocus(),
    exportHandler: DISABLED_EXPORT,
    fullscreen: DISABLED_FULLSCREEN,
    stats: null,
  };
  return (
    <LiveChain stages={stages} index={0} shell={shell} live={idle}>
      {(live) => {
        const table = children(finishShellLive(shell, live));
        return PublishLive ? (
          <PublishLive shell={shell} live={live}>
            {table}
          </PublishLive>
        ) : (
          table
        );
      }}
    </LiveChain>
  );
}
