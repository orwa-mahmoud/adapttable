/**
 * Which demo a feature page mounts under its seam.
 *
 * Every body is lazy, and that is not an optimisation detail: all twenty-one
 * matrix pages boot the same entry module, so a static import here would ship
 * the pivot engine, the PDF writer and the formula parser to a reader who
 * opened the columns page. One `import()` per feature means each page carries
 * its own demo and nothing else.
 */
import type { ComponentType } from "react";

import { preloadKit } from "../kitProviders";
import { type Preloadable, preloadable } from "../preloadable";

/**
 * What a feature body is handed: the theme, and the kit it must render in.
 *
 * The adapter is fixed by the URL rather than chosen on the page — that is the
 * whole point of an adapter-first demo — so no body owns kit state or draws a
 * switcher.
 */
export interface FeatureBodyProps {
  readonly dark: boolean;
  readonly adapter: string;
}

const load = <TModule extends Record<string, unknown>>(
  importer: () => Promise<TModule>,
  name: keyof TModule
): Preloadable<FeatureBodyProps> =>
  preloadable(() =>
    importer().then((module) => ({
      default: module[name] as ComponentType<FeatureBodyProps>,
    }))
  );

/** Feature slug to the demo that page shows. */
export const FEATURE_BODIES: Record<string, Preloadable<FeatureBodyProps>> = {
  accessibility: load(
    () => import("../AccessibilityDemo"),
    "AccessibilityDemo"
  ),
  columns: load(() => import("../ColumnsDemo"), "ColumnsDemo"),
  "column-groups": load(
    () => import("../ColumnGroupsDemo"),
    "ColumnGroupsDemo"
  ),
  editing: load(() => import("../EditingDemo"), "EditingDemo"),
  export: load(() => import("../ExportPdfDemo"), "ExportPdfDemo"),
  filtering: load(() => import("../FilteringDemo"), "FilteringDemo"),
  formulas: load(() => import("../FormulasDemo"), "FormulasDemo"),
  grouping: load(() => import("../GroupingDemo"), "GroupingDemo"),
  "mobile-cards": load(() => import("../MobileDemo"), "MobileDemo"),
  "nested-tables": load(
    () => import("../NestedTablesDemo"),
    "NestedTablesDemo"
  ),
  pivot: load(() => import("../PivotDemo"), "PivotDemo"),
  realtime: load(() => import("../RealtimeDemo"), "RealtimeDemo"),
  aggregation: load(() => import("../AggregationDemo"), "AggregationDemo"),
  "row-reordering": load(
    () => import("../RowReorderingDemo"),
    "RowReorderingDemo"
  ),
  rows: load(() => import("../RowsDemo"), "RowsDemo"),
  rtl: load(() => import("../RtlSection"), "RtlSection"),
  "saved-views": load(() => import("../SavedViewsDemo"), "SavedViewsDemo"),
  scale: load(() => import("../ScaleDemo"), "ScaleDemo"),
  selection: load(() => import("../SelectionDemo"), "SelectionDemo"),
  tree: load(() => import("../TreeDemo"), "TreeDemo"),
  ai: load(() => import("../AiDemo"), "AiDemo"),
};

/**
 * The table an adapter's landing page shows: the kit's own demo, with the
 * features a first look should carry and nothing that needs explaining.
 */
export const LandingTable = preloadable<FeatureBodyProps>(() =>
  import("./LandingTable").then((module) => ({
    default: module.LandingTable,
  }))
);

/**
 * The bodies that mount a kit's provider and table themselves, through
 * `kitProviders`, rather than through the kit's own demo.
 */
const MOUNTS_KIT_TABLE: ReadonlySet<string> = new Set([
  "ai",
  "pivot",
  "saved-views",
  "scale",
]);

/**
 * Fetch what a matrix page's demo renders with, before the page renders: the
 * landing table or the feature's body, and the kit's provider and table where
 * the body mounts them itself. The page then draws its demo in its first
 * render instead of a placeholder.
 *
 * @param slug - The feature's slug, or `null` for an adapter's landing page.
 * @param adapter - The page's kit.
 */
export async function preloadMatrixDemo(
  slug: string | null,
  adapter: string
): Promise<void> {
  const body = slug === null ? LandingTable : FEATURE_BODIES[slug];
  const fetches = body ? [body.preload()] : [];
  if (slug !== null && MOUNTS_KIT_TABLE.has(slug)) {
    fetches.push(preloadKit(adapter));
  }
  await Promise.all(fetches);
}
