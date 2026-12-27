import type { Component } from "vue";

type LoadBody = () => Promise<{ readonly default: Component }>;

/**
 * Feature slug to the demo that page shows. Every matrix page boots the same
 * entry, so each demo is fetched by the page that shows it: a kit's landing
 * page carries no pivot engine, formula parser or assistant.
 */
const FEATURE_BODIES: Readonly<Record<string, LoadBody>> = {
  ai: () => import("./bodies/AiBody.vue"),
  columns: () => import("./bodies/ColumnsBody.vue"),
  aggregation: () => import("./bodies/AggregationBody.vue"),
  pivot: () => import("./bodies/PivotBody.vue"),
  formulas: () => import("./bodies/FormulasBody.vue"),
  rtl: () => import("./bodies/RtlBody.vue"),
  realtime: () => import("./bodies/RealtimeBody.vue"),
  accessibility: () => import("./bodies/AccessibilityBody.vue"),
  filtering: () => import("./bodies/FilteringBody.vue"),
  selection: () => import("./bodies/SelectionBody.vue"),
  "row-reordering": () => import("./bodies/RowReorderingBody.vue"),
  editing: () => import("./bodies/EditingBody.vue"),
  grouping: () => import("./bodies/GroupingBody.vue"),
  export: () => import("./bodies/ExportBody.vue"),
  scale: () => import("./bodies/ScaleBody.vue"),
  "mobile-cards": () => import("./bodies/MobileCardsBody.vue"),
  "saved-views": () => import("./bodies/SavedViewsBody.vue"),
  tree: () => import("./bodies/TreeBody.vue"),
  "nested-tables": () => import("./bodies/NestedTablesBody.vue"),
  rows: () => import("./bodies/RowsBody.vue"),
  "column-groups": () => import("./bodies/ColumnGroupsBody.vue"),
};

const loadLanding: LoadBody = () => import("./bodies/LandingTable.vue");

/** The demo of a matrix page: a feature's own, or the kit's landing table. */
export async function loadBody(slug: string | undefined): Promise<Component> {
  const load = slug === undefined ? loadLanding : FEATURE_BODIES[slug];
  if (!load) throw new Error(`No Vue demo body for feature "${String(slug)}"`);
  const body = await load();
  return body.default;
}
