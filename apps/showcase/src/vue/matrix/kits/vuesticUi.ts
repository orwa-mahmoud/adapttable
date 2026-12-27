/**
 * The real Vuestic UI kit used by every Vue page that boots it, with Vuestic's
 * icon font, its stylesheet and the adapter's.
 */
import "../../kits/vuestic-ui-icons.css";
import "vuestic-ui/dist/vuestic-ui.css";
import "@adapttable/vuestic-ui/styles.css";

import {
  agentApproval,
  TableAssistant,
} from "@adapttable/vuestic-ui/assistant";
import { batchEditing } from "@adapttable/vuestic-ui/batch-editing";
import { bulkActions } from "@adapttable/vuestic-ui/bulk-actions";
import { cards } from "@adapttable/vuestic-ui/cards";
import { cellNavigation } from "@adapttable/vuestic-ui/cell-navigation";
import { cellSpan } from "@adapttable/vuestic-ui/cell-span";
import { collapsibleColumnGroups } from "@adapttable/vuestic-ui/column-groups";
import { columnMenu } from "@adapttable/vuestic-ui/column-menu";
import { columnSelectionCheckbox } from "@adapttable/vuestic-ui/column-selection";
import { commandPalette } from "@adapttable/vuestic-ui/command-palette";
import { contextMenu } from "@adapttable/vuestic-ui/context-menu";
import { densityChooser } from "@adapttable/vuestic-ui/density";
import {
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "@adapttable/vuestic-ui/editing";
import { exportCsv } from "@adapttable/vuestic-ui/export";
import { extraRows } from "@adapttable/vuestic-ui/extra-rows";
import { filters } from "@adapttable/vuestic-ui/filters";
import { findInTable } from "@adapttable/vuestic-ui/find-in-table";
import { fullscreen } from "@adapttable/vuestic-ui/fullscreen";
import { groupingPanel } from "@adapttable/vuestic-ui/grouping-panel";
import { headerFilters } from "@adapttable/vuestic-ui/header-filters";
import { nestedTable } from "@adapttable/vuestic-ui/nested-table";
import { pinnedSummaryRows } from "@adapttable/vuestic-ui/pinned-summary-rows";
import { PivotPanel } from "@adapttable/vuestic-ui/pivot";
import { print } from "@adapttable/vuestic-ui/print";
import { resizableColumns } from "@adapttable/vuestic-ui/resizable-columns";
import { rowActions } from "@adapttable/vuestic-ui/row-actions";
import { rowAppearance } from "@adapttable/vuestic-ui/row-appearance";
import { rowPinning } from "@adapttable/vuestic-ui/row-pinning";
import { rowReorder } from "@adapttable/vuestic-ui/row-reorder";
import {
  savedViews,
  SavedViewsPanel,
} from "@adapttable/vuestic-ui/saved-views";
import { search } from "@adapttable/vuestic-ui/search";
import { selection } from "@adapttable/vuestic-ui/selection";
import { selectionStats } from "@adapttable/vuestic-ui/selection-stats";
import { statusBar } from "@adapttable/vuestic-ui/status-bar";
import { tree } from "@adapttable/vuestic-ui/tree";
import { urlState } from "@adapttable/vuestic-ui/url-state";
import { virtualize } from "@adapttable/vuestic-ui/virtualize";
import { defineComponent, h, watchEffect } from "vue";
import {
  createVuestic,
  useColors,
  VaAvatar,
  VaButton,
  VaChip,
  VaInput,
  VaProgressBar,
  VaSelect,
} from "vuestic-ui";

import type { ShowcaseKit } from "../showcaseKit";
import DataTable from "./tables/VuesticUiDataTable.vue";

/** Vuestic UI's colour preset names for the showcase's status tones. */
const CHIP_COLOR = {
  success: "success",
  error: "danger",
  info: "info",
  neutral: "secondary",
} as const;

/**
 * Vuestic UI's colour preset follows the page's light or dark mode, and the
 * page direction sits on the element around the table.
 */
const Root = defineComponent(
  (props: { dark: boolean; dir: "ltr" | "rtl" }, { slots }) => {
    const { applyPreset } = useColors();
    watchEffect(() => applyPreset(props.dark ? "dark" : "light"));
    return () => h("div", { dir: props.dir }, slots.default?.());
  },
  { name: "VuesticUiShowcaseRoot", props: ["dark", "dir"] }
);

/** Components and feature factories are always from this one kit. */
export const kit: ShowcaseKit = {
  key: "vuestic-ui",
  input: ({ label, part, value, type, disabled, onChange }) =>
    h(VaInput, {
      "aria-label": label,
      "data-adapttable-part": part,
      modelValue: value,
      type,
      disabled,
      autocomplete: "off",
      "onUpdate:modelValue": (next: unknown) => {
        if (typeof next === "string") onChange(next);
      },
    }),
  install: (app, appearance) => {
    app.use(
      createVuestic({
        config: {
          colors: { currentPresetName: appearance.dark ? "dark" : "light" },
        },
      })
    );
  },
  Root,
  avatar: (initials) =>
    h(
      VaAvatar,
      // Vuestic UI scales the initials with the size unless a font size is set.
      {
        size: "2.5rem",
        fontSize: "0.875rem",
        // The element tone with the preset's text colour reads in both modes;
        // white initials on the secondary tone fall under 4.5:1.
        color: "backgroundElement",
        textColor: "textPrimary",
        "aria-hidden": "true",
      },
      () => initials
    ),
  progress: (value, label) =>
    h(VaProgressBar, { modelValue: value, size: 6, "aria-label": label }),
  status: (tone, label) =>
    h(
      VaChip,
      // The outline keeps the tone; the label keeps the surface's text
      // colour, since Vuestic UI's tone colours are too light for its text.
      {
        color: CHIP_COLOR[tone],
        size: "small",
        outline: true,
        style: { color: "inherit" },
      },
      () => label
    ),
  button: ({ label, part, disabled, onClick }) =>
    h(
      VaButton,
      {
        preset: "secondary",
        size: "small",
        "data-adapttable-part": part,
        disabled,
        onClick,
      },
      () => label
    ),
  select: ({ label, part, value, options, disabled, onChange }) =>
    h(VaSelect, {
      "aria-label": label,
      "data-adapttable-part": part,
      modelValue: value,
      disabled,
      options: options.map((option) => ({
        value: option.value,
        text: option.label,
      })),
      valueBy: "value",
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
