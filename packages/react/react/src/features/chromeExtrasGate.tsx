/**
 * Walk the chrome stages the composed features bring: the column layout,
 * grouping, the tree, selection, row actions and pins, expansion, editing and
 * edit history, each after the stages whose values it reads.
 *
 * The base names none of them. A table that composes none walks nothing and
 * never imports their modules.
 */

import {
  type LiveStage,
  warnUnappliedColumnLayout,
} from "@adapttable/core/binding";
import { type ReactNode, useEffect } from "react";

import type { TableChrome } from "../chrome/tableChromeContract";
import { featureHostOf, rememberFeatureHost } from "./featureHost";
import { useFeatureState } from "./featureState";
import { FeatureSlot, useChromeStages } from "./providers";
import type { ChromeExtraSlotProps } from "./slotKeys";
import { COLUMN_SIZING_STATE } from "./stateKeys";
import { TABLE_RUNTIME } from "./tableRuntimeSlot";

/** The props a chrome stage reads and may hand on. */
type StageTableProps<TRow> = ChromeExtraSlotProps<TRow>["props"];

/** What the walk hands on once every stage ran. */
type WalkDone<TRow, TProps> = (
  chrome: TableChrome<TRow>,
  props: TProps
) => ReactNode;

/**
 * Say in development that a passed layout is applied by no stage. Every stage
 * has run by now, so this is known here and nowhere earlier.
 */
function useUnappliedLayoutWarning<TRow>({
  columnLayout,
  defaultColumnLayout,
}: StageTableProps<TRow>): void {
  const live = useFeatureState(COLUMN_SIZING_STATE) !== undefined;
  const passed = columnLayout ?? defaultColumnLayout;
  useEffect(() => {
    if (!live) warnUnappliedColumnLayout(passed);
  }, [live, passed]);
}

/** The end of the walk: the table, under the runtime when a feature reads it. */
function StagesDone<TRow, TProps extends StageTableProps<TRow>>({
  chrome,
  props,
  children,
}: {
  readonly chrome: TableChrome<TRow>;
  readonly props: TProps;
  readonly children: WalkDone<TRow, TProps>;
}): ReactNode {
  useUnappliedLayoutWarning(props);
  const table = children(chrome, props);
  return (
    <FeatureSlot
      slot={TABLE_RUNTIME}
      props={{ chrome, props, children: table }}
      fallback={table}
    />
  );
}

/** One link of the walk: run this stage, then hand the rest what it grew. */
function ChromeStageChain<TRow, TProps extends StageTableProps<TRow>>({
  stages,
  index,
  chrome,
  props,
  children,
}: {
  readonly stages: readonly LiveStage<ReactNode>[];
  readonly index: number;
  readonly chrome: TableChrome<TRow>;
  readonly props: TProps;
  readonly children: WalkDone<TRow, TProps>;
}): ReactNode {
  const stage = stages[index];
  const rest = (
    next: TableChrome<TRow>,
    nextProps: StageTableProps<TRow> | undefined
  ): ReactNode => {
    // A stage hands on the props it was given, grown: the same shape, of the
    // same table. The stages after it read that table's host off them.
    if (nextProps) rememberFeatureHost(nextProps, featureHostOf(props));
    return (
      <ChromeStageChain
        stages={stages}
        index={index + 1}
        chrome={next}
        props={(nextProps ?? props) as TProps}
      >
        {children}
      </ChromeStageChain>
    );
  };
  const run = stage?.render as
    ((props: ChromeExtraSlotProps<TRow>) => ReactNode) | undefined;
  const node: ReactNode = run ? (
    run({ chrome, props, children: rest })
  ) : (
    <StagesDone chrome={chrome} props={props}>
      {children}
    </StagesDone>
  );
  return node;
}

/**
 * Grow base chrome through the composed chrome stages.
 *
 * @public
 */
export function ChromeExtrasGate<
  TRow,
  TProps extends ChromeExtraSlotProps<TRow>["props"],
>({
  chrome,
  props,
  children,
}: {
  readonly chrome: TableChrome<TRow>;
  readonly props: TProps;
  readonly children: (chrome: TableChrome<TRow>, props: TProps) => ReactNode;
}): ReactNode {
  const stages = useChromeStages();
  return (
    <ChromeStageChain stages={stages} index={0} chrome={chrome} props={props}>
      {children}
    </ChromeStageChain>
  );
}
