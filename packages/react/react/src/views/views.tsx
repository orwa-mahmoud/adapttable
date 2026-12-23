/**
 * View modes — `views()` on `@adapttable/react/features`.
 *
 * The provider keeps the mode and the active row in the URL beside the
 * table's own state and publishes them; the base shell reads the mode only to
 * draw `cards` as the mobile layout. A chrome stage names the modes in the
 * table's language on the runtime view, and a host mode replaces the body
 * through `VIEW_BODY`. A table that never imports this never reaches it.
 */

import {
  activeRowSlice,
  activeViewMode,
  defaultViewMode,
  resolveViewModes,
  VIEW_MODE_LABELS,
  viewModeSlice,
  VIEWS_FEATURE,
  VIEWS_LIVE,
  VIEWS_STATE,
  type ViewsContribution,
  type ViewsFeatureState,
  type ViewsOptions,
} from "@adapttable/core/binding";
import { type ReactNode, useMemo } from "react";

import { FeatureStateScope, useFeatureState } from "../features/featureState";
import { type FeatureProviderProps, slotRender } from "../features/providers";
import {
  type ChromeExtraDraw,
  type ChromeExtraSlotProps,
  VIEW_BODY,
  type ViewBodyDraw,
  type ViewBodySlotProps,
} from "../features/slotKeys";
import type {
  NoCall,
  RowTypedFeature,
  TableFeature,
} from "../features/tableFeature";
import { useUrlSlice } from "../url/useUrlSlice";
import { CustomLayout } from "./customLayout";
import type { CustomLayoutRender } from "./viewsContract";

/** The options as the feature object carries them, row type erased. */
type ErasedViewsOptions = ViewsOptions<CustomLayoutRender<unknown>>;

interface ViewsTableFeature<TRow> extends TableFeature<TRow> {
  readonly viewOptions: ViewsOptions<CustomLayoutRender<TRow>>;
}

const NO_CONFIG = {};

function ViewsProvider({
  feature,
  table,
  children,
}: Readonly<FeatureProviderProps>): ReactNode {
  const options = (feature as ViewsTableFeature<unknown>).viewOptions;
  // The keys only: the stage names the modes in the table's language.
  const modes = useMemo(
    () => resolveViewModes(options, VIEW_MODE_LABELS),
    [options]
  );
  const fallback = defaultViewMode(options);
  const [requested, setMode] = useUrlSlice(table, viewModeSlice, {
    defaultMode: fallback,
  });
  const [activeRowId, setActiveRow] = useUrlSlice(
    table,
    activeRowSlice,
    NO_CONFIG
  );
  const mode = activeViewMode(modes, requested, fallback).key;
  const state = useMemo<ViewsFeatureState>(
    () => ({ mode, setMode, activeRowId, setActiveRow }),
    [mode, setMode, activeRowId, setActiveRow]
  );
  return (
    <FeatureStateScope stateKey={VIEWS_STATE} value={state}>
      {children}
    </FeatureStateScope>
  );
}

function ViewsStage<TRow>({
  chrome,
  props,
  children,
  options,
}: Readonly<ChromeExtraSlotProps<TRow>> & {
  readonly options: ErasedViewsOptions;
}): ReactNode {
  const state = useFeatureState(VIEWS_STATE);
  const labels = chrome.table.labels;
  const modes = useMemo(
    () =>
      resolveViewModes(options, labels).map(({ key, label }) => ({
        key,
        label,
      })),
    [options, labels]
  );
  const views = useMemo<ViewsContribution | undefined>(
    () =>
      state && {
        modes,
        mode: state.mode,
        setMode: state.setMode,
        activeRowId: state.activeRowId,
        setActiveRow: state.setActiveRow,
      },
    [modes, state]
  );
  const next = useMemo(() => ({ ...chrome, views }), [chrome, views]);
  return children(next, props);
}

function ViewBody<TRow>({
  view,
  props,
  body,
  options,
}: Readonly<ViewBodySlotProps<TRow>> & {
  readonly options: ErasedViewsOptions;
}): ReactNode {
  const state = useFeatureState(VIEWS_STATE);
  const mode = state
    ? options.modes?.find((candidate) => candidate.key === state.mode)
    : undefined;
  const node: ReactNode =
    state === undefined || mode === undefined ? (
      body
    ) : (
      <CustomLayout<TRow> view={view} props={props} mode={mode} state={state} />
    );
  return node;
}

/** The row is the table's own when the feature is written inside it. @public */
export function views<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Switch the table between view modes: the built-in `table` and `cards`, and
 * layouts the host draws in place of the body. The mode and the active row
 * live in the URL and in saved views.
 *
 * ```tsx
 * views<Invoice>({
 *   modes: [{ key: "list", label: "List", render: (view) => <List view={view} /> }],
 * })
 * ```
 *
 * @param options - The host's modes and the default mode.
 * @returns The feature, ready for the table's `features`.
 * @throws When a host mode takes `table` or `cards`, a key repeats, or the
 *   default names no mode.
 *
 * @public
 */
export function views<TRow>(
  options?: ViewsOptions<CustomLayoutRender<TRow>>
): TableFeature<TRow>;
export function views<TRow>(
  options: ViewsOptions<CustomLayoutRender<TRow>> = {}
): TableFeature<TRow> {
  // Fail at the call, where the mistake is, not on first render.
  resolveViewModes(options, VIEW_MODE_LABELS);
  const erased: ErasedViewsOptions = options;
  const feature: ViewsTableFeature<TRow> = {
    ...VIEWS_FEATURE,
    viewOptions: options,
    provider: { Provider: ViewsProvider },
    renders: [
      slotRender<ChromeExtraDraw>(VIEWS_LIVE, (props) => (
        <ViewsStage {...props} options={erased} />
      )),
      slotRender<ViewBodyDraw>(VIEW_BODY, (props) => (
        <ViewBody {...props} options={erased} />
      )),
    ],
  };
  return feature;
}
