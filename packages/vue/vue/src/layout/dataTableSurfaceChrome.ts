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

function bodyContent<TRow>(props: DataTableSurfaceChromeProps<TRow>): VNode {
  const { model: shell, options, slots, content } = props;
  const { table } = shell;
  const names = options.classNames ?? NO_CLASS_NAMES;
  const labels = table.labels.value;
  const source = shell.source.value;
  const button = (attrs: Attrs, child: VNodeChild) =>
    slots.Button({ attrs, content: child });
  // A host view mode replaces the body; the error state stays the kit's.
  const custom = shell.state.get(viewsModelKey()).value?.body;
  if (custom !== undefined && !table.errorState.value)
    return h(Fragment, null, [custom()]);
  if (table.bodyRegion.value === "skeleton")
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
              rows: options.skeletonRows ?? source.limit,
              columns: shell.desktop.value.columnCount,
              mobile: table.isMobile.value,
              classNames: names,
            }),
          ]),
          h("span", { style: liveStyle }, labels.loading),
        ]),
      ]
    );
  if (table.bodyRegion.value === "empty" && !table.errorState.value)
    return h(
      "output",
      {
        "data-adapttable-part": "empty",
        class: names.empty,
      },
      [
        contentSlot(
          content.empty,
          {
            noResults: table.emptyVariant.value === "noResults",
            clear: table.clearSearchAndFilters,
          },
          () => [
            h(Fragment, null, [
              table.emptyVariant.value === "noResults"
                ? labels.noResults
                : labels.noData,
              table.emptyVariant.value === "noResults"
                ? button(
                    {
                      type: "button",
                      "data-adapttable-part": "empty-clear",
                      class: names.emptyClear,
                      onClick: table.clearSearchAndFilters,
                    },
                    labels.clearAll
                  )
                : null,
            ]),
          ]
        ),
      ]
    );
  if (!table.rows.value.length) return createCommentVNode();
  const body = table.isMobile.value
    ? slots.Mobile({ model: shell.mobile.value, classNames: names })
    : slots.Desktop({ model: shell.desktop.value, classNames: names });
  return h(Fragment, null, [body]);
}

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
  return options.searchable !== false ||
    table.isMobile.value ||
    content.toolbar ||
    drawsSomething(entries) ||
    shell.rowActions.value?.canAdd
    ? h("div", { "data-adapttable-part": "toolbar", class: names.toolbar }, [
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
        table.isMobile.value && table.sortByOptions.value.length
          ? [
              h("div", [
                h("span", labels.sortBy),
                slots.Select({
                  attrs: {
                    "aria-label": labels.sortBy,
                    "data-adapttable-part": "sort-select",
                    class: names.sortSelect,
                  },
                  label: labels.sortBy,
                  value: table.sortBy.value ?? "",
                  options: [
                    { value: "", label: "" },
                    ...table.sortByOptions.value,
                  ],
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
                  "aria-label":
                    table.sortDir.value === "asc"
                      ? labels.sortDescending
                      : labels.sortAscending,
                  "data-adapttable-part": "sort-direction",
                  class: names.sortDirectionButton,
                  onClick: () =>
                    shell.source.value.setSort(
                      table.sortBy.value,
                      table.sortDir.value === "asc" ? "desc" : "asc"
                    ),
                },
                table.sortDir.value === "asc"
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
      ])
    : null;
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
    const body = () => (table.errorState.value ? null : scroll());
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
        table.errorState.value
          ? h(
              "div",
              {
                role: "alert",
                "data-adapttable-part": "error",
                class: names.error,
              },
              [
                contentSlot(content.error, table.errorState.value, () => [
                  h("strong", labels.errorTitle),
                  h("p", labels.errorMessage),
                  h(Fragment, null, [
                    table.errorState.value?.retry
                      ? button(
                          {
                            type: "button",
                            disabled: table.errorState.value.retrying,
                            "data-adapttable-part": "retry-button",
                            class: names.retry,
                            onClick: () => table.errorState.value?.retry?.(),
                          },
                          labels.retry
                        )
                      : null,
                  ]),
                ]),
              ]
            )
          : null,
        table.isRefreshing.value
          ? h(
              "div",
              {
                role: "status",
                "data-adapttable-part": "refresh-indicator",
                class: names.refreshing,
              },
              labels.loading
            )
          : null,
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
