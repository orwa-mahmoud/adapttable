/**
 * The real BootstrapVue Next kit used by every Vue page that boots it, with
 * Bootstrap's stylesheet, the kit's own and the adapter's.
 */
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-vue-next/dist/bootstrap-vue-next.css";
import "@adapttable/bootstrap-vue-next/styles.css";

import {
  agentApproval,
  TableAssistant,
} from "@adapttable/bootstrap-vue-next/assistant";
import { batchEditing } from "@adapttable/bootstrap-vue-next/batch-editing";
import { bulkActions } from "@adapttable/bootstrap-vue-next/bulk-actions";
import { cards } from "@adapttable/bootstrap-vue-next/cards";
import { cellNavigation } from "@adapttable/bootstrap-vue-next/cell-navigation";
import { cellSpan } from "@adapttable/bootstrap-vue-next/cell-span";
import { collapsibleColumnGroups } from "@adapttable/bootstrap-vue-next/column-groups";
import { columnMenu } from "@adapttable/bootstrap-vue-next/column-menu";
import { columnSelectionCheckbox } from "@adapttable/bootstrap-vue-next/column-selection";
import { commandPalette } from "@adapttable/bootstrap-vue-next/command-palette";
import { contextMenu } from "@adapttable/bootstrap-vue-next/context-menu";
import { densityChooser } from "@adapttable/bootstrap-vue-next/density";
import {
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "@adapttable/bootstrap-vue-next/editing";
import { exportCsv } from "@adapttable/bootstrap-vue-next/export";
import { extraRows } from "@adapttable/bootstrap-vue-next/extra-rows";
import { filters } from "@adapttable/bootstrap-vue-next/filters";
import { findInTable } from "@adapttable/bootstrap-vue-next/find-in-table";
import { fullscreen } from "@adapttable/bootstrap-vue-next/fullscreen";
import { groupingPanel } from "@adapttable/bootstrap-vue-next/grouping-panel";
import { headerFilters } from "@adapttable/bootstrap-vue-next/header-filters";
import { nestedTable } from "@adapttable/bootstrap-vue-next/nested-table";
import { pinnedSummaryRows } from "@adapttable/bootstrap-vue-next/pinned-summary-rows";
import { PivotPanel } from "@adapttable/bootstrap-vue-next/pivot";
import { print } from "@adapttable/bootstrap-vue-next/print";
import { resizableColumns } from "@adapttable/bootstrap-vue-next/resizable-columns";
import { rowActions } from "@adapttable/bootstrap-vue-next/row-actions";
import { rowAppearance } from "@adapttable/bootstrap-vue-next/row-appearance";
import { rowPinning } from "@adapttable/bootstrap-vue-next/row-pinning";
import { rowReorder } from "@adapttable/bootstrap-vue-next/row-reorder";
import {
  savedViews,
  SavedViewsPanel,
} from "@adapttable/bootstrap-vue-next/saved-views";
import { search } from "@adapttable/bootstrap-vue-next/search";
import { selection } from "@adapttable/bootstrap-vue-next/selection";
import { selectionStats } from "@adapttable/bootstrap-vue-next/selection-stats";
import { statusBar } from "@adapttable/bootstrap-vue-next/status-bar";
import { tree } from "@adapttable/bootstrap-vue-next/tree";
import { urlState } from "@adapttable/bootstrap-vue-next/url-state";
import { virtualize } from "@adapttable/bootstrap-vue-next/virtualize";
import {
  BApp,
  BAvatar,
  BBadge,
  BButton,
  BFormInput,
  BFormSelect,
  BProgress,
} from "bootstrap-vue-next";
import { defineComponent, h } from "vue";

import { useBootstrapColorMode } from "../../kits/bootstrapColorMode";
import type { ShowcaseKit } from "../showcaseKit";
import DataTable from "./tables/BootstrapVueNextDataTable.vue";

/** Bootstrap's badge variants for the showcase's status tones. */
const BADGE_VARIANT = {
  success: "success",
  error: "danger",
  info: "info",
  neutral: "secondary",
} as const;

/**
 * BootstrapVue Next's app provider, with the page direction on the element
 * around the table and Bootstrap's colour mode on the page.
 */
const Root = defineComponent(
  (props: { dark: boolean; dir: "ltr" | "rtl" }, { slots }) => {
    useBootstrapColorMode(() => props.dark);
    return () =>
      h(BApp, null, {
        default: () => h("div", { dir: props.dir }, slots.default?.()),
      });
  },
  { name: "BootstrapVueNextShowcaseRoot", props: ["dark", "dir"] }
);

/** Components and feature factories are always from this one kit. */
export const kit: ShowcaseKit = {
  key: "bootstrap-vue-next",
  input: ({ label, part, value, type, disabled, onChange }) =>
    h(BFormInput, {
      "aria-label": label,
      "data-adapttable-part": part,
      modelValue: value,
      type,
      disabled,
      size: "sm",
      autocomplete: "off",
      "onUpdate:modelValue": (next: unknown) => {
        if (typeof next === "string") onChange(next);
      },
    }),
  Root,
  avatar: (initials) =>
    h(BAvatar, {
      text: initials,
      size: "2.5rem",
      variant: "secondary",
      "aria-hidden": "true",
    }),
  progress: (value, label) =>
    h(BProgress, { value, max: 100, height: "6px", "aria-label": label }),
  status: (tone, label) =>
    h(BBadge, { variant: BADGE_VARIANT[tone] }, () => label),
  button: ({ label, part, disabled, onClick }) =>
    h(
      BButton,
      {
        variant: "outline-secondary",
        size: "sm",
        "data-adapttable-part": part,
        disabled,
        onClick,
      },
      () => label
    ),
  select: ({ label, part, value, options, disabled, onChange }) =>
    h(BFormSelect, {
      "aria-label": label,
      "data-adapttable-part": part,
      modelValue: value,
      disabled,
      size: "sm",
      options: options.map((option) => ({
        value: option.value,
        text: option.label,
      })),
      style: { width: "10rem" },
      "onUpdate:modelValue": (next: unknown) => {
        if (typeof next === "string") onChange(next);
      },
    }),
  DataTable,
  cards,
  search,
  urlState,
  PivotPanel,
  SavedViewsPanel,
  TableAssistant,
  agentApproval,
  bulkActions,
  cellNavigation,
  cellSpan,
  collapsibleColumnGroups,
  columnMenu,
  columnSelectionCheckbox,
  densityChooser,
  editHistory,
  editing,
  batchEditing,
  rowEditing,
  undoRedoButtons,
  exportCsv,
  filters,
  fullscreen,
  groupingPanel,
  print,
  extraRows,
  findInTable,
  selection,
  selectionStats,
  commandPalette,
  contextMenu,
  headerFilters,
  nestedTable,
  pinnedSummaryRows,
  resizableColumns,
  rowActions,
  rowPinning,
  rowReorder,
  savedViews,
  statusBar,
  tree,
  rowAppearance,
  virtualize,
};
