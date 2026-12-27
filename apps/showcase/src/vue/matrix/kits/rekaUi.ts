/** The real Reka UI kit used by every Vue page that boots it. */
import "../../kits/reka-theme.css";

import { agentApproval, TableAssistant } from "@adapttable/reka-ui/assistant";
import { batchEditing } from "@adapttable/reka-ui/batch-editing";
import { bulkActions } from "@adapttable/reka-ui/bulk-actions";
import { cards } from "@adapttable/reka-ui/cards";
import { cellNavigation } from "@adapttable/reka-ui/cell-navigation";
import { cellSpan } from "@adapttable/reka-ui/cell-span";
import { collapsibleColumnGroups } from "@adapttable/reka-ui/column-groups";
import { columnMenu } from "@adapttable/reka-ui/column-menu";
import { columnSelectionCheckbox } from "@adapttable/reka-ui/column-selection";
import { commandPalette } from "@adapttable/reka-ui/command-palette";
import { contextMenu } from "@adapttable/reka-ui/context-menu";
import { densityChooser } from "@adapttable/reka-ui/density";
import {
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "@adapttable/reka-ui/editing";
import { exportCsv } from "@adapttable/reka-ui/export";
import { extraRows } from "@adapttable/reka-ui/extra-rows";
import { filters } from "@adapttable/reka-ui/filters";
import { findInTable } from "@adapttable/reka-ui/find-in-table";
import { fullscreen } from "@adapttable/reka-ui/fullscreen";
import { groupingPanel } from "@adapttable/reka-ui/grouping-panel";
import { headerFilters } from "@adapttable/reka-ui/header-filters";
import { nestedTable } from "@adapttable/reka-ui/nested-table";
import { pinnedSummaryRows } from "@adapttable/reka-ui/pinned-summary-rows";
import { PivotPanel } from "@adapttable/reka-ui/pivot";
import { print } from "@adapttable/reka-ui/print";
import { resizableColumns } from "@adapttable/reka-ui/resizable-columns";
import { rowActions } from "@adapttable/reka-ui/row-actions";
import { rowAppearance } from "@adapttable/reka-ui/row-appearance";
import { rowPinning } from "@adapttable/reka-ui/row-pinning";
import { rowReorder } from "@adapttable/reka-ui/row-reorder";
import { savedViews, SavedViewsPanel } from "@adapttable/reka-ui/saved-views";
import { search } from "@adapttable/reka-ui/search";
import { selection } from "@adapttable/reka-ui/selection";
import { selectionStats } from "@adapttable/reka-ui/selection-stats";
import { statusBar } from "@adapttable/reka-ui/status-bar";
import { tree } from "@adapttable/reka-ui/tree";
import { urlState } from "@adapttable/reka-ui/url-state";
import { virtualize } from "@adapttable/reka-ui/virtualize";
import {
  AvatarFallback,
  AvatarRoot,
  ConfigProvider,
  Primitive,
  ProgressIndicator,
  ProgressRoot,
  ToggleGroupItem,
  ToggleGroupRoot,
} from "reka-ui";
import { defineComponent, h } from "vue";

import type { ShowcaseKit } from "../showcaseKit";
import DataTable from "./tables/RekaUiDataTable.vue";

/** Reka's config provider is the kit's direction and locale. */
const Root = defineComponent(
  (props: { dark: boolean; dir: "ltr" | "rtl" }, { slots }) =>
    () =>
      h(
        ConfigProvider,
        { dir: props.dir, locale: props.dir === "rtl" ? "ar" : "en" },
        { default: () => slots.default?.() }
      ),
  { name: "RekaShowcaseRoot", props: ["dark", "dir"] }
);

/** Components and feature factories are always from this one kit. */
export const kit: ShowcaseKit = {
  key: "reka-ui",
  Root,
  input: ({ label, part, value, type, disabled, onChange }) =>
    h(Primitive, {
      as: "input",
      "aria-label": label,
      "data-adapttable-part": part,
      class: "mx-kit-input",
      value,
      type: type ?? "text",
      disabled,
      autocomplete: "off",
      onInput: (event: Event) => {
        if (event.target instanceof HTMLInputElement)
          onChange(event.target.value);
      },
    }),
  avatar: (initials) =>
    h(AvatarRoot, { class: "demo-mobile-avatar", "aria-hidden": "true" }, () =>
      h(AvatarFallback, null, () => initials)
    ),
  progress: (value, label) =>
    h(
      ProgressRoot,
      {
        modelValue: value,
        max: 100,
        class: "demo-mobile-progress",
        "aria-label": label,
      },
      () => h(ProgressIndicator, { style: { width: `${value}%` } })
    ),
  status: (tone, label) =>
    h(
      Primitive,
      { as: "span", class: "mx-status", "data-status-tone": tone },
      () => label
    ),
  button: ({ label, part, disabled, onClick }) =>
    h(
      Primitive,
      {
        as: "button",
        type: "button",
        class: "mx-kit-button",
        "data-adapttable-part": part,
        disabled,
        onClick,
      },
      () => label
    ),
  select: ({ label, part, value, options, disabled, onChange }) =>
    h(
      ToggleGroupRoot,
      {
        type: "single",
        "aria-label": label,
        "data-adapttable-part": part,
        class: "mx-kit-choice",
        modelValue: value,
        disabled,
        "onUpdate:modelValue": (next: unknown) => {
          if (typeof next === "string" && next) onChange(next);
        },
      },
      () =>
        options.map((option) =>
          h(
            ToggleGroupItem,
            { key: option.value, value: option.value },
            () => option.label
          )
        )
    ),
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
