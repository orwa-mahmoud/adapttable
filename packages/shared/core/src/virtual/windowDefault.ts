/**
 * When a table windows by default.
 *
 * The host's explicit `virtualize` choice wins. A paged body stays direct.
 * A grouping, a tree, or a source that does not hold the full filtered set
 * stays direct too. Otherwise the body windows at or above the measured row
 * count for its binding and layout. A layout with no measured count stays
 * direct.
 */

/**
 * Which binding owns a measured window count.
 *
 * @public
 */
export type WindowBinding = "react" | "vue" | "angular";

/**
 * Desktop rows or phone cards.
 *
 * @public
 */
export type WindowLayout = "desktop" | "mobile";

/**
 * The measured row counts, one map per binding.
 *
 * @public
 */
export interface WindowThresholds {
  /** React's counts. A missing layout stays direct. */
  readonly react: Partial<Record<WindowLayout, number>>;
  /** Vue's counts. A missing layout stays direct. */
  readonly vue: Partial<Record<WindowLayout, number>>;
  /** Angular's counts. A missing layout stays direct. */
  readonly angular: Partial<Record<WindowLayout, number>>;
}

/**
 * Lowest rendered-row count that windows by default. A missing layout stays
 * direct. Measured at 100, 250, 500 and 1,000 rows, 4× CPU, on three kits of
 * each binding: the count is the lowest where, on every one of the three, that
 * size and every larger one reach first rows sooner in at least 4 of 5 trials,
 * and slow scroll frames (p95) grow by more than a frame in fewer than 4 of 5.
 * Vue phones reach first rows sooner too, and scroll a frame slower at every
 * size from 250 rows, so they stay direct. A host's `virtualize()` or
 * `virtualize(false)` still decides.
 *
 * @public
 */
export const WINDOW_ROW_THRESHOLDS: WindowThresholds = {
  react: { desktop: 500, mobile: 100 },
  vue: { desktop: 1000 },
  angular: { desktop: 1000, mobile: 500 },
};

/**
 * What {@link windowByDefault} reads.
 *
 * @public
 */
export interface WindowDefaultInput {
  /** Which binding's measured count to use. */
  readonly binding: WindowBinding;
  /** Desktop rows or phone cards. */
  readonly layout: WindowLayout;
  /** Rows the body would mount if it rendered every one. */
  readonly rowCount: number;
  /** The host passed `virtualize`. Left out, the host did not choose. */
  readonly explicit?: boolean;
  /** A paged body already caps the rows, so it does not window by default. */
  readonly paged?: boolean;
  /**
   * A grouping model is published. Stays direct until that body is measured.
   * Left out, grouping does not by itself keep the body direct.
   */
  readonly grouped?: boolean;
  /**
   * A tree model is published. Stays direct until that body is measured.
   * Left out, a tree does not by itself keep the body direct.
   */
  readonly tree?: boolean;
  /**
   * The source holds the full filtered set. `false` stays direct, because
   * the source already owns its page. Left out, the row count is trusted.
   */
  readonly fullDataset?: boolean;
}

/**
 * Whether this body windows.
 *
 * @param input - The binding, layout, row count and the host's choice.
 * @param thresholds - The measured counts. Defaults to {@link WINDOW_ROW_THRESHOLDS}.
 *
 * @public
 */
export function windowByDefault(
  input: WindowDefaultInput,
  thresholds: WindowThresholds = WINDOW_ROW_THRESHOLDS
): boolean {
  if (input.explicit !== undefined) return input.explicit;
  if (input.paged === true) return false;
  if (input.grouped === true || input.tree === true) return false;
  if (input.fullDataset === false) return false;
  const threshold = thresholds[input.binding][input.layout];
  return threshold !== undefined && input.rowCount >= threshold;
}

/**
 * A composed feature the window decision can read.
 *
 * @public
 */
export interface WindowFeatureChoice {
  /** The feature id. `virtualize` is the window feature. */
  readonly id: string;
  /** The feature's option patch. */
  apply?(...args: never[]): unknown;
}

/**
 * The host's window choice.
 *
 * A `virtualize` prop wins. Otherwise a composed feature with that id is a
 * choice: `virtualize(false)` stays direct and any other patch windows.
 * No prop and no feature means the host did not choose.
 *
 * @param virtualizeProp - The host's `virtualize` prop, when it set one.
 * @param features - The host's features, already flattened.
 *
 * @public
 */
export function explicitWindowChoice(
  virtualizeProp: boolean | undefined,
  features: readonly WindowFeatureChoice[] | undefined
): boolean | undefined {
  if (typeof virtualizeProp === "boolean") return virtualizeProp;
  const feature = features?.find((entry) => entry.id === "virtualize");
  if (!feature?.apply) return undefined;
  const patch = feature.apply();
  if (typeof patch !== "object" || patch === null) return true;
  return (patch as { readonly virtualize?: unknown }).virtualize !== false;
}
