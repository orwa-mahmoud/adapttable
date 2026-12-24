/**
 * Cell navigation as a composed feature — keyboard grid focus over the
 * table body.
 *
 * The headless hook stays {@link injectGridFocus}; this factory only turns
 * the capability on so a kit can list it with the other features.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  injectGridFocus,
  SURFACE_GRID,
  SURFACE_HANDLES,
  SURFACE_OCCUPIED,
} from "@adapttable/angular";
import type { CellRange } from "@adapttable/core";
import { coreCellNavigation } from "@adapttable/core/binding";

import { withFeatureCode } from "../featureCode";

/**
 * Options for {@link cellNavigation}.
 *
 * @public
 */
export interface CellNavigationOptions {
  /**
   * Called when the selected cell rectangle changes. `null` when the
   * selection clears.
   */
  readonly onRangeChange?: (range: CellRange | null) => void;
  /** Ctrl/Cmd+X and the menu's Cut, after the clipboard write succeeds. */
  readonly onCut?: (range: CellRange) => void;
  /**
   * Paste into the focused rectangle: every edit of the gesture in one call,
   * in place of the editor's per-cell `onCellEdit`.
   */
  readonly onPaste?: (edits: readonly unknown[]) => unknown;
  /**
   * Fill the rectangle from its focus cell: every edit of the gesture in one
   * call, in place of the editor's per-cell `onCellEdit`.
   */
  readonly onFill?: (edits: readonly unknown[]) => unknown;
}

/**
 * A keyboard grid with a focused cell.
 *
 * ```ts
 * import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
 *
 * features: [cellNavigation()]
 * ```
 *
 * Compose it to turn the grid on. The table has no input that does this.
 *
 * @param options - Optional range, cut, paste and fill callbacks.
 * @returns The feature.
 *
 * @public
 */
export function cellNavigation(
  options: CellNavigationOptions = {}
): AdaptTableFeature {
  const feature: CellNavigationFeature = {
    ...coreCellNavigation({
      ...(options.onRangeChange
        ? { onRangeChange: options.onRangeChange }
        : {}),
      ...(options.onCut ? { onCut: options.onCut } : {}),
      ...(options.onPaste ? { onPaste: options.onPaste } : {}),
      ...(options.onFill ? { onFill: options.onFill } : {}),
    }),
    cellNavigationOptions: options,
    mount(context) {
      // The rendered table already built this grid through the feature's
      // implementation. A headless mount is the one that constructs it.
      if (context.state.get(SURFACE_GRID)()) return;
      const occupied = context.state.get(SURFACE_OCCUPIED)();
      if (occupied?.grid) return;
      const handles = context.injector.get(SURFACE_HANDLES, null);
      if (!handles) return;
      const grid = injectGridFocus({
        table: handles.table,
        enabled: true,
        // Kept across re-declarations: the latest declaration's callback.
        onRangeChange: (range) => {
          cellNavigationOptionsOf(context.feature(), options).onRangeChange?.(
            range
          );
        },
        injector: context.injector,
      });
      context.state.set(SURFACE_GRID, grid);
      return () => {
        context.state.set(SURFACE_GRID, undefined);
      };
    },
  };
  return withFeatureCode(
    feature,
    FEATURE_IMPLEMENTATIONS.gridFocus,
    injectGridFocus
  );
}

/** The declaration's options, so a kept grid reads the latest. */
interface CellNavigationFeature extends AdaptTableFeature {
  readonly cellNavigationOptions: CellNavigationOptions;
}

function cellNavigationOptionsOf(
  feature: object,
  fallback: CellNavigationOptions
): CellNavigationOptions {
  return "cellNavigationOptions" in feature
    ? (feature as CellNavigationFeature).cellNavigationOptions
    : fallback;
}
