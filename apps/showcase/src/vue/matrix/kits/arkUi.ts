/** The real Ark UI kit used by every Vue page that boots it. */
import "../../kits/ark-ui-theme.css";

import {
  agentApproval,
  TableAssistant,
} from "@adapttable/vue-ark-ui/assistant";
import { batchEditing } from "@adapttable/vue-ark-ui/batch-editing";
import { bulkActions } from "@adapttable/vue-ark-ui/bulk-actions";
import { cards } from "@adapttable/vue-ark-ui/cards";
import { cellNavigation } from "@adapttable/vue-ark-ui/cell-navigation";
import { cellSpan } from "@adapttable/vue-ark-ui/cell-span";
import { collapsibleColumnGroups } from "@adapttable/vue-ark-ui/column-groups";
import { columnMenu } from "@adapttable/vue-ark-ui/column-menu";
import { columnSelectionCheckbox } from "@adapttable/vue-ark-ui/column-selection";
import { commandPalette } from "@adapttable/vue-ark-ui/command-palette";
import { contextMenu } from "@adapttable/vue-ark-ui/context-menu";
import { densityChooser } from "@adapttable/vue-ark-ui/density";
import {
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "@adapttable/vue-ark-ui/editing";
import { exportCsv } from "@adapttable/vue-ark-ui/export";
import { extraRows } from "@adapttable/vue-ark-ui/extra-rows";
import { filters } from "@adapttable/vue-ark-ui/filters";
import { findInTable } from "@adapttable/vue-ark-ui/find-in-table";
import { fullscreen } from "@adapttable/vue-ark-ui/fullscreen";
import { groupingPanel } from "@adapttable/vue-ark-ui/grouping-panel";
import { headerFilters } from "@adapttable/vue-ark-ui/header-filters";
import { nestedTable } from "@adapttable/vue-ark-ui/nested-table";
import { pinnedSummaryRows } from "@adapttable/vue-ark-ui/pinned-summary-rows";
import { PivotPanel } from "@adapttable/vue-ark-ui/pivot";
import { print } from "@adapttable/vue-ark-ui/print";
import { resizableColumns } from "@adapttable/vue-ark-ui/resizable-columns";
import { rowActions } from "@adapttable/vue-ark-ui/row-actions";
import { rowAppearance } from "@adapttable/vue-ark-ui/row-appearance";
import { rowPinning } from "@adapttable/vue-ark-ui/row-pinning";
import { rowReorder } from "@adapttable/vue-ark-ui/row-reorder";
import {
  savedViews,
  SavedViewsPanel,
} from "@adapttable/vue-ark-ui/saved-views";
import { search } from "@adapttable/vue-ark-ui/search";
import { selection } from "@adapttable/vue-ark-ui/selection";
import { selectionStats } from "@adapttable/vue-ark-ui/selection-stats";
import { statusBar } from "@adapttable/vue-ark-ui/status-bar";
import { tree } from "@adapttable/vue-ark-ui/tree";
import { urlState } from "@adapttable/vue-ark-ui/url-state";
import { virtualize } from "@adapttable/vue-ark-ui/virtualize";
import {
  AvatarFallback,
  AvatarRoot,
  ProgressRange,
  ProgressRoot,
  ProgressTrack,
  ToggleGroupItem,
  ToggleGroupRoot,
} from "@ark-ui/vue";
import { ark } from "@ark-ui/vue/factory";
import { LocaleProvider } from "@ark-ui/vue/locale";
import { defineComponent, h } from "vue";

import type { ShowcaseKit } from "../showcaseKit";
import DataTable from "./tables/ArkUiDataTable.vue";

/** Ark's locale provider is the kit's language, and its script the direction. */
const Root = defineComponent(
  (props: { dark: boolean; dir: "ltr" | "rtl" }, { slots }) =>
    () =>
      h(
        LocaleProvider,
        { locale: props.dir === "rtl" ? "ar" : "en-US" },
        { default: () => slots.default?.() }
      ),
  { name: "ArkShowcaseRoot", props: ["dark", "dir"] }
);

/** Components and feature factories are always from this one kit. */
export const kit: ShowcaseKit = {
  key: "ark-ui",
  Root,
  input: ({ label, part, value, type, disabled, onChange }) =>
    h(ark.input, {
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
        "aria-label": label,
      },
      () =>
        h(ProgressTrack, { class: "demo-mobile-progress" }, () =>
          h(ProgressRange, { style: { width: `${value}%` } })
        )
    ),
  status: (tone, label) =>
    h(ark.span, { class: "mx-status", "data-status-tone": tone }, () => label),
  button: ({ label, part, disabled, onClick }) =>
    h(
      ark.button,
      {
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
        "aria-label": label,
        "data-adapttable-part": part,
        class: "mx-kit-choice",
        modelValue: [value],
        disabled,
        onValueChange: (details: { readonly value: string[] }) => {
          const next = details.value[0];
          if (next) onChange(next);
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
