/**
 * View modes: the built-in `table` and `cards`, and the layouts a host
 * declares, which replace the table body with the host's own drawing.
 *
 * Bindings resolve the modes, keep the chosen mode and the active row in the
 * URL, and draw; this module holds the rules they share.
 */
import { defineFeature } from "../features/defineFeature";
import { featureStateKey } from "../features/featureKeys";
import { VIEW_MODE_LABELS } from "../labelGroups/viewModeLabels";
import type { TableLabels } from "../types";
import { PARAM_ACTIVE_ROW, PARAM_VIEW } from "../url/urlParams";

/**
 * The modes every `views` table has.
 *
 * @public
 */
export const BUILT_IN_VIEW_MODES = ["table", "cards"] as const;

/**
 * One built-in mode's key.
 *
 * @public
 */
export type BuiltInViewMode = (typeof BUILT_IN_VIEW_MODES)[number];

/**
 * The mode a table shows when neither the options nor the URL name one.
 *
 * @public
 */
export const DEFAULT_VIEW_MODE: BuiltInViewMode = "table";

/**
 * A host-defined view mode.
 *
 * @typeParam TRender - The binding's render type for a custom layout.
 *
 * @public
 */
export interface ViewModeDef<TRender> {
  /** The mode's key, written to the URL. `table` and `cards` are taken. */
  readonly key: string;
  /** The mode's name in a mode switcher. */
  readonly label: string;
  /** Draws the layout in place of the table body. */
  readonly render: TRender;
  /** Items on one line; measured from the first line when omitted. */
  readonly itemsPerLine?: number;
  /** A line's height in pixels before it is measured. Defaults to 120. */
  readonly estimateLineSize?: number;
}

/**
 * The options of the `views` feature.
 *
 * @typeParam TRender - The binding's render type for a custom layout.
 *
 * @public
 */
export interface ViewsOptions<TRender> {
  /** Host modes, shown after the built-in `table` and `cards`. */
  readonly modes?: readonly ViewModeDef<TRender>[];
  /** The mode shown when the URL names none. Defaults to `table`. */
  readonly defaultMode?: string;
}

/**
 * One resolved mode: a built-in one, or a host mode with its definition.
 *
 * @typeParam TRender - The binding's render type for a custom layout.
 *
 * @public
 */
export interface ResolvedViewMode<TRender> {
  readonly key: string;
  readonly label: string;
  /** The host's definition; `undefined` for `table` and `cards`. */
  readonly host: ViewModeDef<TRender> | undefined;
}

/**
 * A line's estimated height, in pixels, when the mode gives none.
 *
 * @public
 */
export const DEFAULT_LINE_SIZE = 120;

function isBuiltIn(key: string): key is BuiltInViewMode {
  return (BUILT_IN_VIEW_MODES as readonly string[]).includes(key);
}

/**
 * The modes a `views` table offers, built-in first, checked once.
 *
 * @param options - The feature's options.
 * @param labels - The table's resolved strings for the built-in modes.
 * @returns `table`, `cards`, then the host modes in declared order.
 * @throws When a host mode takes a built-in key, a key is declared twice, or
 *   `defaultMode` names no declared mode.
 *
 * @public
 */
export function resolveViewModes<TRender>(
  options: ViewsOptions<TRender>,
  labels: Pick<Required<TableLabels>, "viewModeTable" | "viewModeCards">
): readonly ResolvedViewMode<TRender>[] {
  const resolved: ResolvedViewMode<TRender>[] = [
    { key: "table", label: labels.viewModeTable, host: undefined },
    { key: "cards", label: labels.viewModeCards, host: undefined },
  ];
  const seen = new Set<string>();
  for (const mode of options.modes ?? []) {
    if (isBuiltIn(mode.key)) {
      throw new Error(
        `views: mode key "${mode.key}" is built in; choose another key`
      );
    }
    if (seen.has(mode.key)) {
      throw new Error(`views: mode key "${mode.key}" is declared twice`);
    }
    seen.add(mode.key);
    resolved.push({ key: mode.key, label: mode.label, host: mode });
  }
  const fallback = options.defaultMode;
  if (
    fallback !== undefined &&
    !resolved.some((mode) => mode.key === fallback)
  ) {
    throw new Error(`views: defaultMode "${fallback}" is not a declared mode`);
  }
  return resolved;
}

/**
 * The mode a table shows when the URL names none.
 *
 * @public
 */
export function defaultViewMode(options: ViewsOptions<unknown>): string {
  return options.defaultMode ?? DEFAULT_VIEW_MODE;
}

/**
 * The mode to draw for `key`: the declared mode, or the default one when the
 * key (a stale or hand-edited URL) names no declared mode.
 *
 * @public
 */
export function activeViewMode<TRender>(
  modes: readonly ResolvedViewMode<TRender>[],
  key: string,
  fallback: string
): ResolvedViewMode<TRender> {
  const found =
    modes.find((mode) => mode.key === key) ??
    modes.find((mode) => mode.key === fallback);
  if (found === undefined) {
    throw new Error(
      `views: neither "${key}" nor the default "${fallback}" is a declared mode`
    );
  }
  return found;
}

/**
 * The `views` feature's contract: its strings and the URL params it owns.
 *
 * @public
 */
export const VIEWS_FEATURE = /* @__PURE__ */ defineFeature({
  id: "views",
  labels: VIEW_MODE_LABELS,
  urlKeys: [PARAM_VIEW, PARAM_ACTIVE_ROW],
});

/**
 * What a `views` table publishes on its runtime view, for the table link, a
 * host control and the assistant.
 *
 * @public
 */
export interface ViewsContribution {
  /** Every mode, built-in first. */
  readonly modes: readonly { readonly key: string; readonly label: string }[];
  /** The mode shown. */
  readonly mode: string;
  readonly setMode: (key: string) => void;
  /** The active row's id in a custom layout, if any. */
  readonly activeRowId: string | undefined;
  readonly setActiveRow: (id: string | undefined) => void;
}

/**
 * What a `views` table's feature state holds: the mode shown, kept in the
 * URL, and the active row. The base shell reads `mode` to draw `cards` as
 * the mobile layout at any width.
 *
 * @public
 */
export interface ViewsFeatureState {
  /** The declared mode shown (an unknown URL key already fell back). */
  readonly mode: string;
  readonly setMode: (key: string) => void;
  readonly activeRowId: string | undefined;
  readonly setActiveRow: (id: string | undefined) => void;
}

/**
 * Feature-state key for the `views` feature. Published only while `views`
 * is composed.
 *
 * @public
 */
export const VIEWS_STATE = featureStateKey<ViewsFeatureState>("views");

/**
 * Whether a `views` table shows its built-in `cards` mode, which the shell
 * draws as the mobile card layout at any width.
 *
 * @public
 */
export function showsCards(state: ViewsFeatureState | undefined): boolean {
  return state?.mode === "cards";
}
