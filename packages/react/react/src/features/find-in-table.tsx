/**
 * Find-in-table — `@adapttable/<kit>/find-in-table`.
 *
 * The factory and the hook live together on this entry, so a table that
 * never imports it never carries the find walk. The hook mounts in-tree as
 * find's live stage.
 */

import { type GridCell } from "@adapttable/core";
import {
  coreFindInTable,
  findMatchRow,
  liveStageKey,
  sourceWindowStart,
} from "@adapttable/core/binding";
import { type ReactNode, useContext, useEffect, useMemo } from "react";

import { drawnColumns } from "../chrome/drawnColumns";
import {
  FindStateContext,
  useFindScroll,
  useFindShortcut,
  withFindMarks,
} from "../find/findMarks";
import { type FindInTableState, useFindInTable } from "../find/useFindInTable";
import { useLatest } from "../hooks/useLatest";
import { RowScrollContext } from "../virtual/rowScroll";
import { FIND_BAR_RENDER } from "./areaRegions";
import { useDrawnSource } from "./drawnRows";
import type { LiveStageProps } from "./liveStage";
import { slotRender, useFeatureSlotFilled } from "./providers";
import { type FindLiveSlotProps } from "./slotKeys";
import { CELL_NAV_STAGE } from "./stageKeys";
import type { StaticTableFeature } from "./tableFeature";

/** Find's live stage: reads nothing, writes the matches. */
const FIND_STAGE = liveStageKey<LiveStageProps<unknown>>("find-in-table", {
  reads: [],
  writes: "find",
});

/**
 * Find's marks on a grid without cell navigation: reads the matches and the
 * grid, and marks the matching cells. With cell navigation the grid marks
 * them itself.
 */
const FIND_MARKS_STAGE = liveStageKey<LiveStageProps<unknown>>("find-marks", {
  reads: ["find", "gridFocus"],
  writes: "findMarks",
});

function FindMarksStage<TRow>({
  shell,
  live,
  children,
}: LiveStageProps<TRow>): ReactNode {
  const { gridFocus, find } = live;
  const windowStart = sourceWindowStart(shell.chrome.source);
  // Every row draws again when the grid it reads is another one.
  const marked = useMemo(
    () =>
      gridFocus.enabled
        ? gridFocus
        : withFindMarks(gridFocus, find, windowStart),
    [gridFocus, find, windowStart]
  );
  return children({ ...live, gridFocus: marked });
}

/** Build the find walk's inputs from the shell and run it. */
function FindStage<TRow>({
  shell,
  live,
  children,
}: LiveStageProps<TRow>): ReactNode {
  const chrome = shell.chrome;
  const source = useDrawnSource(shell);
  const findProps = {
    enabled: shell.chromeProps.findInTable === true,
    rows: source.rows,
    columns: drawnColumns(chrome),
    firstRowIndex: sourceWindowStart(source),
    // Same resolved adapter the shell already owns — find rides the table URL
    // and Saved Views without a second History binding.
    urlAdapter: shell.urlAdapter,
    urlSync: shell.chromeProps.urlSync,
    urlKey: shell.chromeProps.urlKey,
    root: chrome.rootRef,
    children: (find: FindInTableState) => children({ ...live, find }),
  } satisfies FindLiveSlotProps<TRow>;
  return <LiveFind {...findProps} />;
}

/**
 * Ask a virtualized body to render the match the walk moved to. The mark, the
 * scroll into view and the grid's focus all need the row's element, and a row
 * outside the window has none until the window reaches it.
 */
function useScrollMatchIntoWindow<TRow>(
  rows: readonly TRow[],
  firstRowIndex: number | undefined,
  current: GridCell | null
): void {
  // The virtual body above belongs to this table, so it scrolls this table's
  // rows; the context is one module-level value and cannot carry the type.
  const scrollToRow = useContext(RowScrollContext) as
    ((row: TRow) => void) | null;
  // Keyed on the walk alone: rows arriving must not pull the reader back to a
  // match they scrolled away from, so the rest is read through a ref.
  const latest = useLatest({ rows, firstRowIndex, scrollToRow });
  useEffect(() => {
    const {
      rows: loaded,
      firstRowIndex: first,
      scrollToRow: scroll,
    } = latest.current;
    if (!scroll) return;
    const row = findMatchRow(loaded, first, current);
    if (row !== undefined) scroll(row);
  }, [current, latest]);
}

/** Run find: the walk, its shortcut, and scrolling the match into view. */
export function LiveFind<TRow>({
  children,
  root,
  ...options
}: Readonly<FindLiveSlotProps<TRow>>): ReactNode {
  const find = useFindInTable(options);
  // With cell navigation the grid takes focus to the match a step reached.
  // Without it, and while the query is typed, find brings the match into view.
  const gridNavigation = useFeatureSlotFilled(CELL_NAV_STAGE);
  useFindShortcut(root, find.openBar);
  useScrollMatchIntoWindow(options.rows, options.firstRowIndex, find.current);
  useFindScroll(root, find.current, !gridNavigation || find.walk === 0);
  return (
    <FindStateContext.Provider value={find}>
      {children(find)}
    </FindStateContext.Provider>
  );
}

const DRAWS = [
  /* @__PURE__ */ slotRender(FIND_STAGE, (props) => <FindStage {...props} />),
  /* @__PURE__ */ slotRender(FIND_MARKS_STAGE, (props) => (
    <FindMarksStage {...props} />
  )),
  FIND_BAR_RENDER,
];

/**
 * Add the find bar, opened with Ctrl/Cmd+F with focus anywhere in the table,
 * from a `?find=` link, or from a kit's toolbar control
 * (`findInTable({ button: true })` from a kit subpath).
 *
 * @public
 */
export function findInTable(): StaticTableFeature {
  return {
    ...coreFindInTable(),
    renders: DRAWS,
  };
}
