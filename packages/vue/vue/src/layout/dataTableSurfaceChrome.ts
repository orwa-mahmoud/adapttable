import { desktopScrollBoxStyle } from "@adapttable/core/binding";
import {
  createCommentVNode,
  createTextVNode,
  Fragment,
  type FunctionalComponent,
  h,
  isVNode,
  mergeProps,
  renderSlot,
  type SetupContext,
  type VNode,
  type VNodeChild,
} from "vue";

import { type Attrs, type ElementRef, elementRef } from "../attrs";
import { drawsSomething } from "../features/toolbarEntries";
import type {
  DataTableClassNames,
  DataTableProps,
  DataTableSlots,
} from "../tableAdapterContracts";
import type { UseDataTableShellResult } from "../useDataTableShell";
import { viewsModelKey } from "../views/contracts";
import { renderPaginationFooter } from "./paginationFooterChrome";
import { NO_CLASS_NAMES } from "./tableChrome";
import { TableFooterChrome } from "./tableSummaryChrome";

/** Required kit paint for the shared table surface. */

/**
 * The scroll box's style: core's rule, with a numeric height in px for Vue's
 * style binding and a string height kept in the host's own unit.
 */
function scrollBoxStyle(
  maxHeight: unknown,
  anyPinned: boolean
): Record<string, string> | undefined {
  if (typeof maxHeight === "string") return { maxHeight, overflow: "auto" };
  const box = desktopScrollBoxStyle(
    typeof maxHeight === "number" ? maxHeight : undefined,
    anyPinned
  );
  if (!box) return undefined;
  if (!("maxHeight" in box)) return { overflowX: box.overflowX };
  return { maxHeight: `${String(box.maxHeight)}px`, overflow: "auto" };
}

export interface DataTableSurfaceSlots<TRow> {
  readonly Search: (props: {
    /** Includes native onInput; model-driven controls consume it when wiring onChange. */
    readonly attrs: Attrs;
    readonly label: string;
    readonly value: string;
    readonly onChange: (value: string) => void;
    readonly classNames: DataTableClassNames;
  }) => VNodeChild;
  readonly Select: (props: {
    readonly attrs: Attrs;
    readonly label: string;
    readonly value: string;
    readonly options: readonly {
      readonly value: string;
      readonly label: string;
    }[];
    readonly onChange: (value: string) => void;
  }) => VNodeChild;
  readonly Button: (props: {
    readonly attrs: Attrs;
    readonly content: VNodeChild;
  }) => VNodeChild;
  readonly Loading: (props: {
    readonly rows: number;
    readonly columns: number;
    readonly mobile: boolean;
    /** Whether the table's own header stands above, so only rows are drawn. */
    readonly underHeader?: boolean;
    readonly classNames: DataTableClassNames;
  }) => VNodeChild;
  readonly Desktop: (props: {
    readonly model: UseDataTableShellResult<TRow>["desktop"]["value"];
    readonly classNames: DataTableClassNames;
  }) => VNodeChild;
  readonly Mobile: (props: {
    readonly model: UseDataTableShellResult<TRow>["mobile"]["value"];
    readonly classNames: DataTableClassNames;
  }) => VNodeChild;
  /**
   * The kit's own empty state, in place of the plain message. Drawn when the
   * host fills no `empty` slot of its own.
   */
  readonly Empty?: (props: SurfaceEmptyProps) => VNodeChild;
  /**
   * The kit's own error state, in place of the plain title and message.
   * Drawn when the host fills no `error` slot of its own.
   */
  readonly Error?: (props: SurfaceErrorProps) => VNodeChild;
  /** The kit's own refresh line, in place of the plain label. */
  readonly Refreshing?: (props: SurfaceRefreshingProps) => VNodeChild;
}

/** A button the surface asks a kit's state to draw. */
export interface SurfaceActionProps {
  /** The button's attributes: its part, its class and what it does. */
  readonly attrs: Attrs;
  /** What the button reads. */
  readonly label: string;
}

/** What a kit's empty state draws. */
export interface SurfaceEmptyProps {
  /** For the kit's root element: the role, the part and the host's class. */
  readonly attrs: Attrs;
  /** Why nothing shows. */
  readonly message: string;
  /** Clears search and filters, when they are why nothing shows. */
  readonly clear?: SurfaceActionProps;
}

/** What a kit's error state draws. */
export interface SurfaceErrorProps {
  /** For the kit's root element: the role, the part and the host's class. */
  readonly attrs: Attrs;
  /** The short statement that loading failed. */
  readonly title: string;
  /** What to do about it. */
  readonly message: string;
  /** Loads again, when the source can. */
  readonly retry?: SurfaceActionProps;
}

/** What a kit's refresh line draws. */
export interface SurfaceRefreshingProps {
  /** For the kit's root element: the role, the part and the host's class. */
  readonly attrs: Attrs;
  /** What the line says. */
  readonly label: string;
}

/** The shell remains the sole state owner; this component renders structure. */
export interface DataTableSurfaceChromeProps<TRow> {
  readonly model: UseDataTableShellResult<TRow>;
  readonly options: Pick<
    DataTableProps<TRow>,
    "searchable" | "skeletonRows" | "classNames" | "maxHeight"
  >;
  readonly slots: DataTableSurfaceSlots<TRow>;
  readonly content: DataTableSlots<TRow>;
  readonly rootRef: ElementRef;
  readonly scrollRef: ElementRef;
}

const liveStyle = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
} as const;

function slotNodes(value: VNodeChild): VNode[] {
  if (Array.isArray(value)) return value.flatMap(slotNodes);
  if (isVNode(value)) return [value];
  if (value == null || typeof value === "boolean")
    return [createCommentVNode()];
  return [createTextVNode(String(value))];
}
function contentSlot<TProps>(
  slot: ((props: TProps) => VNodeChild) | undefined,
  props: TProps,
  fallback?: () => VNode[]
): VNode {
  return renderSlot(
    slot ? { default: () => slotNodes(slot(props)) } : {},
    "default",
    {},
    fallback
  );
}

/**
 * The empty state: the kit's own when it has one and the host fills no slot of
 * its own, else a plain line with a button that clears the search and filters.
 */
function emptyState<TRow>(props: DataTableSurfaceChromeProps<TRow>): VNode {
  const { model: shell, options, slots, content } = props;
  const { table } = shell;
  const names = options.classNames ?? NO_CLASS_NAMES;
  const labels = table.labels.value;
  const noResults = table.emptyVariant.value === "noResults";
  const message = noResults ? labels.noResults : labels.noData;
  const clear = noResults
    ? {
        attrs: {
          type: "button",
          "data-adapttable-part": "empty-clear",
          class: names.emptyClear,
          onClick: table.clearSearchAndFilters,
        },
        label: labels.clearAll,
      }
    : undefined;
  // The kit's own empty state is its root: the part sits on it, with the
  // role the plain `output` has by itself.
  if (slots.Empty && !content.empty)
    return h(Fragment, null, [
      slots.Empty({
        attrs: {
          role: "status",
          "data-adapttable-part": "empty",
          class: names.empty,
        },
        message,
        clear,
      }),
    ]);
  return h(
    "output",
    {
      "data-adapttable-part": "empty",
      class: names.empty,
    },
    [
      contentSlot(
        content.empty,
        { noResults, clear: table.clearSearchAndFilters },
        () => [
          h(Fragment, null, [
            message,
            clear
              ? slots.Button({ attrs: clear.attrs, content: clear.label })
              : null,
          ]),
        ]
      ),
    ]
  );
}

/** The first load, or a load without a row to show: the host's, else the kit's. */
function loadingState<TRow>(props: DataTableSurfaceChromeProps<TRow>): VNode {
  const { model: shell, options, slots, content } = props;
  const { table } = shell;
  const names = options.classNames ?? NO_CLASS_NAMES;
  return h(
    "div",
    {
      role: "status",
      "aria-busy": "true",
      "data-adapttable-part": "loading",
      class: names.loading,
    },
    [
      contentSlot(content.loading, {}, () => [
        h(Fragment, null, [
          slots.Loading({
            rows: options.skeletonRows ?? shell.source.value.limit,
            columns: shell.desktop.value.columnCount,
            mobile: table.isMobile.value,
            underHeader: shell.emptyUnderHeader.value,
            classNames: names,
          }),
        ]),
        h("span", { style: liveStyle }, table.labels.value.loading),
      ]),
    ]
  );
}

/**
 * The desktop table with its header alone. Pinned, extra and total rows
 * belong to the rows, so they go with them.
 */
function headerOnly<TRow>(
  model: UseDataTableShellResult<TRow>["desktop"]["value"]
): UseDataTableShellResult<TRow>["desktop"]["value"] {
  return { ...model, rows: [], bodySlots: undefined, summary: undefined };
}

function bodyContent<TRow>(props: DataTableSurfaceChromeProps<TRow>): VNode {
  const { model: shell, options, slots, content } = props;
  const { table } = shell;
  const names = options.classNames ?? NO_CLASS_NAMES;
  const labels = table.labels.value;
  const source = shell.source.value;
  // A host view mode replaces the body; the error state stays the kit's.
  const custom = shell.state.get(viewsModelKey()).value?.body;
  if (custom !== undefined && !table.errorState.value)
    return h(Fragment, null, [custom()]);
  // The same table with and without rows: the header, its open filter and the
  // focus in it stay the same elements. What takes the rows' place follows the
  // scroll box.
  if (shell.emptyUnderHeader.value)
    return h(Fragment, null, [
      slots.Desktop({
        model: headerOnly(shell.desktop.value),
        classNames: names,
      }),
    ]);
  if (table.bodyRegion.value === "skeleton") return loadingState(props);
  if (table.bodyRegion.value === "empty" && !table.errorState.value)
    return emptyState(props);
  if (!table.rows.value.length) return createCommentVNode();
  const body = table.isMobile.value
    ? slots.Mobile({ model: shell.mobile.value, classNames: names })
    : slots.Desktop({ model: shell.desktop.value, classNames: names });
  return h(Fragment, null, [body]);
}

/** The phone's sort choice and its label on one line, wide enough to read. */
const SORT_FIELD = {
  display: "flex",
  flex: "1 1 10rem",
  alignItems: "center",
  gap: "0.5rem",
  // A library's select may be wide at rest: it shrinks before the page grows.
  minWidth: 0,
};
const SORT_SELECT = { flex: "1 1 6rem", minWidth: "6rem" };

function toolbarContent<TRow>(
  props: DataTableSurfaceChromeProps<TRow>
): VNodeChild {
  const { model: shell, options, slots, content } = props;
  const { table } = shell;
  const names = options.classNames ?? NO_CLASS_NAMES;
  const labels = table.labels.value;
  const button = (attrs: Attrs, child: VNodeChild) =>
    slots.Button({ attrs, content: child });
  const entries = shell.renderToolbarExtras({ ...names });
  const sortOptions = table.toolbarSortOptions.value;
  return options.searchable !== false ||
    table.isMobile.value ||
    sortOptions.length > 0 ||
    content.toolbar ||
    content.toolbarStart ||
    content.toolbarEnd ||
    drawsSomething(entries) ||
    shell.rowActions.value?.canAdd
    ? h("div", { "data-adapttable-part": "toolbar", class: names.toolbar }, [
        content.toolbarStart ? contentSlot(content.toolbarStart, {}) : null,
        options.searchable !== false
          ? slots.Search({
              attrs: {
                ...table.searchInputAttrs(),
                "data-adapttable-part": "search",
                class: names.searchInput,
              },
              label: labels.search,
              value: table.searchValue.value,
              onChange: table.setSearchValue,
              classNames: names,
            })
          : null,
        sortOptions.length > 0
          ? [
              h("div", { style: SORT_FIELD }, [
                h("span", labels.sortBy),
                slots.Select({
                  attrs: {
                    style: SORT_SELECT,
                    "aria-label": labels.sortBy,
                    "data-adapttable-part": "sort-select",
                    class: names.sortSelect,
                  },
                  label: labels.sortBy,
                  value: table.sortBy.value ?? "",
                  options: [{ value: "", label: "—" }, ...sortOptions],
                  onChange: (value) =>
                    shell.source.value.setSort(
                      value || undefined,
                      table.sortDir.value
                    ),
                }),
              ]),
              button(
                {
                  type: "button",
                  disabled: !table.sortBy.value,
                  "data-adapttable-part": "sort-direction",
                  class: names.sortDirectionButton,
                  onClick: () =>
                    shell.source.value.setSort(
                      table.sortBy.value,
                      table.sortDir.value === "desc" ? "asc" : "desc"
                    ),
                },
                table.sortDir.value === "desc"
                  ? labels.sortAscending
                  : labels.sortDescending
              ),
            ]
          : null,
        contentSlot(content.toolbar, {}),
        entries,
        shell.rowActions.value?.canAdd
          ? button(
              {
                type: "button",
                "data-adapttable-part": "add-row",
                class: names.addRow,
                onClick: () => shell.rowActions.value?.addRow(),
              },
              labels.addRow
            )
          : null,
        content.toolbarEnd ? contentSlot(content.toolbarEnd, {}) : null,
      ])
    : null;
}

/**
 * The error state: the kit's own when it has one and the host fills no slot
 * of its own, else a plain alert with the title, the message and a retry.
 */
function errorState<TRow>(
  props: DataTableSurfaceChromeProps<TRow>,
  button: (attrs: Attrs, child: VNodeChild) => VNodeChild
): VNodeChild {
  const { model: shell, options, slots, content } = props;
  const { table } = shell;
  const error = table.errorState.value;
  if (!error) return null;
  const names = options.classNames ?? NO_CLASS_NAMES;
  const labels = table.labels.value;
  const attrs: Attrs = {
    role: "alert",
    "data-adapttable-part": "error",
    class: names.error,
  };
  const retry: Attrs = {
    type: "button",
    disabled: error.retrying,
    "data-adapttable-part": "retry-button",
    class: names.retry,
    onClick: () => table.errorState.value?.retry?.(),
  };
  return slots.Error && !content.error
    ? slots.Error({
        attrs,
        title: labels.errorTitle,
        message: labels.errorMessage,
        retry: error.retry ? { attrs: retry, label: labels.retry } : undefined,
      })
    : h("div", attrs, [
        contentSlot(content.error, error, () => [
          h("strong", labels.errorTitle),
          h("p", labels.errorMessage),
          h(Fragment, null, [error.retry ? button(retry, labels.retry) : null]),
        ]),
      ]);
}

/** The line shown while rows load again: the kit's own, or its plain label. */
function refreshLine<TRow>(
  props: DataTableSurfaceChromeProps<TRow>
): VNodeChild {
  const names = props.options.classNames ?? NO_CLASS_NAMES;
  const label = props.model.table.labels.value.loading;
  const attrs: Attrs = {
    role: "status",
    "data-adapttable-part": "refresh-indicator",
    class: names.refreshing,
  };
  return props.slots.Refreshing
    ? props.slots.Refreshing({ attrs, label })
    : h("div", attrs, label);
}

/** The table body in a component of its own: what it reads redraws it alone. */
const SurfaceBody: FunctionalComponent = (_props, { slots }) =>
  slots.default?.();

/** Shared table structure; the adapter supplies every visible control. */
export const DataTableSurfaceChrome = /* @__PURE__ */ Object.assign(
  function DataTableSurfaceChrome<TRow>(
    props: DataTableSurfaceChromeProps<TRow>,
    context: Pick<SetupContext, "attrs">
  ): VNodeChild {
    const { model: shell, options, slots, content } = props;
    for (const name of [
      "Search",
      "Select",
      "Button",
      "Loading",
      "Desktop",
      "Mobile",
    ] as const)
      if (typeof slots[name] !== "function")
        throw new Error(
          `AdaptTable: DataTableSurfaceChrome requires the ${name} slot.`
        );
    const { table } = shell;
    const names = options.classNames ?? NO_CLASS_NAMES;
    const labels = table.labels.value;
    const source = shell.source.value;
    const pagination = table.pagination.value;
    const maxHeight = options.maxHeight ?? shell.featureOptions.value.maxHeight;
    const button = (attrs: Attrs, child: VNodeChild) =>
      slots.Button({ attrs, content: child });
    const sidePanelLayout = shell.sidePanelLayout.value;
    const body = (): VNodeChild => {
      const headerAlone = shell.emptyUnderHeader.value;
      if (table.errorState.value) return null;
      if (!headerAlone) return scroll();
      // Beside the scroll box, so a wide table never scrolls it out of sight.
      return [
        scroll(),
        table.bodyRegion.value === "skeleton"
          ? loadingState(props)
          : emptyState(props),
      ];
    };
    const scroll = () =>
      h(
        "div",
        {
          ref: elementRef(props.scrollRef),
          tabindex: maxHeight == null ? "-1" : "0",
          "data-adapttable-part": "scroll-box",
          // A pinned column sticks inside its own scroll box, as in every
          // binding; a string height keeps the host's unit.
          style: scrollBoxStyle(
            maxHeight,
            Object.keys(table.layout.value.state.pinned).length > 0
          ),
          class: names.scroll,
          "aria-busy":
            source.isLoading || table.isRefreshing.value ? "true" : undefined,
        },
        [
          bodyContent(props),
          table.canLoadMore.value
            ? h(
                "div",
                {
                  ...table.loadMoreAttrs(),
                  "data-adapttable-part": "load-more",
                  class: names.loadMore,
                },
                [
                  button(
                    {
                      ...table.loadMoreButtonAttrs(),
                      "data-adapttable-part": "load-more-button",
                      class: names.loadMoreButton,
                    },
                    labels.loadMore
                  ),
                ]
              )
            : null,
        ]
      );
    return h(
      "div",
      mergeProps(context.attrs, {
        ref: elementRef(props.rootRef),
        dir: table.dir.value,
        "data-adapttable-part": "root",
        "data-density": shell.density.value,
        class: names.root,
      }),
      [
        shell.rowReorder.value
          ? h(
              "span",
              {
                role: "status",
                "aria-live": "polite",
                "aria-atomic": "true",
                "data-adapttable-part": "row-reorder-announcer",
                class: names.rowReorderAnnouncer,
                style: liveStyle,
              },
              shell.rowReorder.value.snapshot.announcement
            )
          : null,
        toolbarContent(props),
        shell.renderActiveFilterChips(),
        shell.renderBulkActions({ ...names }),
        shell.renderBatchEditBar(),
        shell.renderAgentApproval({ ...names }),
        shell.renderNavigationBefore({ ...names }),
        errorState(props, button),
        table.isRefreshing.value ? refreshLine(props) : null,
        shell.groupingPanel.value ? shell.renderGroupingPanel() : null,
        // Drawn inside a component in either case: what the body reads
        // draws the body again, not the toolbar and the pager around it.
        sidePanelLayout
          ? h(
              sidePanelLayout,
              {
                open: shell.sidePanel.value?.open != null,
                reserved: true,
                side: shell.sidePanel.value?.side,
                mobile: table.isMobile.value,
                panel: () => shell.renderSidePanel({ ...names }),
              },
              { default: body }
            )
          : h(SurfaceBody, null, { default: body }),
        shell.renderActionOverlays({ ...names }),
        content.tableFooter
          ? h(TableFooterChrome, {
              content: content.tableFooter,
              className: names.tableFooter,
            })
          : null,
        table.showFooter.value
          ? renderPaginationFooter(
              {
                page: pagination.safePage,
                totalPages: pagination.totalPages,
                limit: source.limit,
                pageSizeOptions: table.pageSizeOptions.value,
                // Rows nobody counted have no range to show.
                total:
                  source.pageCount === undefined ? source.total : undefined,
                fromIndex: pagination.fromIndex,
                toIndex: pagination.toIndex,
                onPageChange: (page) => table.setPage(page),
                onPageStep: (delta) =>
                  table.setPage(table.pagination.value.safePage + delta),
                onLimitChange: (limit) => table.setLimit(limit),
                labels,
                classNames: names,
              },
              slots
            )
          : null,
        shell.renderNavigationAfter({ ...names }),
        h(
          "span",
          {
            role: "status",
            "aria-live": "polite",
            "aria-atomic": "true",
            "data-adapttable-part": "table-status-announcer",
            class: names.tableStatusAnnouncer,
            style: liveStyle,
          },
          table.statusAnnouncement.value
        ),
        shell.renderTableAssistant(),
      ]
    );
  },
  {
    props: ["model", "options", "slots", "content", "rootRef", "scrollRef"],
    inheritAttrs: false,
  }
);
