/** The real Naive UI kit used by every Vue page that boots it. */
import { agentApproval, TableAssistant } from "@adapttable/naive-ui/assistant";
import { batchEditing } from "@adapttable/naive-ui/batch-editing";
import { bulkActions } from "@adapttable/naive-ui/bulk-actions";
import { cards } from "@adapttable/naive-ui/cards";
import { cellNavigation } from "@adapttable/naive-ui/cell-navigation";
import { cellSpan } from "@adapttable/naive-ui/cell-span";
import { collapsibleColumnGroups } from "@adapttable/naive-ui/column-groups";
import { columnMenu } from "@adapttable/naive-ui/column-menu";
import { columnSelectionCheckbox } from "@adapttable/naive-ui/column-selection";
import { commandPalette } from "@adapttable/naive-ui/command-palette";
import { contextMenu } from "@adapttable/naive-ui/context-menu";
import { densityChooser } from "@adapttable/naive-ui/density";
import {
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "@adapttable/naive-ui/editing";
import { exportCsv } from "@adapttable/naive-ui/export";
import { extraRows } from "@adapttable/naive-ui/extra-rows";
import { filters } from "@adapttable/naive-ui/filters";
import { findInTable } from "@adapttable/naive-ui/find-in-table";
import { fullscreen } from "@adapttable/naive-ui/fullscreen";
import { groupingPanel } from "@adapttable/naive-ui/grouping-panel";
import { headerFilters } from "@adapttable/naive-ui/header-filters";
import { nestedTable } from "@adapttable/naive-ui/nested-table";
import { pinnedSummaryRows } from "@adapttable/naive-ui/pinned-summary-rows";
import { PivotPanel } from "@adapttable/naive-ui/pivot";
import { print } from "@adapttable/naive-ui/print";
import { resizableColumns } from "@adapttable/naive-ui/resizable-columns";
import { rowActions } from "@adapttable/naive-ui/row-actions";
import { rowAppearance } from "@adapttable/naive-ui/row-appearance";
import { rowPinning } from "@adapttable/naive-ui/row-pinning";
import { rowReorder } from "@adapttable/naive-ui/row-reorder";
import { savedViews, SavedViewsPanel } from "@adapttable/naive-ui/saved-views";
import { search } from "@adapttable/naive-ui/search";
import { selection } from "@adapttable/naive-ui/selection";
import { selectionStats } from "@adapttable/naive-ui/selection-stats";
import { statusBar } from "@adapttable/naive-ui/status-bar";
import { tree } from "@adapttable/naive-ui/tree";
import { urlState } from "@adapttable/naive-ui/url-state";
import { virtualize } from "@adapttable/naive-ui/virtualize";
import {
  arDZ,
  darkTheme,
  enUS,
  NAvatar,
  NButton,
  NConfigProvider,
  NInput,
  NProgress,
  NSelect,
  NTag,
  unstableButtonRtl,
} from "naive-ui";
import { defineComponent, h, shallowRef, useId } from "vue";

import type { ShowcaseKit } from "../showcaseKit";
import DataTable from "./tables/NaiveUiDataTable.vue";

const TAG_TYPE = {
  success: "success",
  error: "error",
  info: "info",
  neutral: "default",
} as const;

/** Naive UI's theme and locale come from its config provider. */
const Root = defineComponent(
  (props: { dark: boolean; dir: "ltr" | "rtl" }, { slots }) =>
    () =>
      h(
        NConfigProvider,
        {
          theme: props.dark ? darkTheme : null,
          locale: props.dir === "rtl" ? arDZ : enUS,
          rtl: props.dir === "rtl" ? [unstableButtonRtl] : undefined,
        },
        { default: () => slots.default?.() }
      ),
  { name: "NaiveUiShowcaseRoot", props: ["dark", "dir"] }
);

/** Native selector semantics live on its actual input, menu and option nodes. */
const Select = defineComponent(
  (props: Parameters<ShowcaseKit["select"]>[0]) => {
    const open = shallowRef(false);
    const listId = useId();
    return () =>
      h(NSelect, {
        "data-adapttable-part": props.part,
        value: props.value,
        disabled: props.disabled,
        filterable: true,
        inputProps: {
          role: "combobox",
          "aria-label": props.label,
          "aria-autocomplete": "list",
          "aria-expanded": open.value,
          "aria-controls": listId,
        },
        menuProps: { id: listId, role: "listbox", "aria-label": props.label },
        nodeProps: (option) => ({
          role: "option",
          "aria-selected": option.value === props.value,
        }),
        options: props.options.map((option) => ({
          label: option.label,
          value: option.value,
        })),
        style: { width: "10rem" },
        "onUpdate:show": (next: boolean) => {
          open.value = next;
        },
        "onUpdate:value": (next: unknown) => {
          if (typeof next === "string") props.onChange(next);
        },
      });
  },
  {
    name: "NaiveUiShowcaseSelect",
    props: ["label", "part", "value", "options", "disabled", "onChange"],
  }
);

/** Components and feature factories are always from this one kit. */
export const kit: ShowcaseKit = {
  key: "naive-ui",
  input: ({ label, part, value, type, disabled, onChange }) =>
    h(NInput, {
      inputProps: { "aria-label": label },
      "data-adapttable-part": part,
      value,
      type: type ?? "text",
      disabled,
      autocomplete: "off",
      onUpdateValue: onChange,
    }),
  Root,
  avatar: (initials) =>
    h(
      NAvatar,
      {
        round: true,
        size: 40,
        "aria-hidden": "true",
        style: {
          color: "inherit",
          backgroundColor: "color-mix(in srgb, currentColor 8%, transparent)",
        },
      },
      () => initials
    ),
  progress: (value, label) =>
    h(NProgress, {
      type: "line",
      percentage: value,
      showIndicator: false,
      "aria-label": label,
    }),
  status: (tone, label) =>
    h(
      NTag,
      {
        type: TAG_TYPE[tone],
        size: "small",
        round: true,
        bordered: false,
        style: { color: "inherit" },
      },
      () => label
    ),
  button: ({ label, part, disabled, onClick }) =>
    h(
      NButton,
      { "data-adapttable-part": part, disabled, onClick },
      () => label
    ),
  select: (props) => h(Select, props),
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
