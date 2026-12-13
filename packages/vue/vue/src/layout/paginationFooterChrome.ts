/**
 * The paged footer: rows per page, the row range, "page n of m" and the page
 * buttons. The table surface draws it, and each kit's `PaginationFooter` draws
 * the same footer with the same kit controls, fed by props.
 */
import {
  pageSizeOptions as standardPageSizes,
  type TableLabels,
} from "@adapttable/core";
import { paginationSlots, resolveTableLabels } from "@adapttable/core/binding";
import { defineComponent, Fragment, h, type VNode, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { DataTableClassNames } from "../tableAdapterContracts";
import { NO_CLASS_NAMES } from "./tableChrome";

/**
 * The kit controls the footer draws with: its select and its button.
 *
 * @public
 */
export interface PaginationFooterControls {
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
}

/**
 * Props for a kit's `PaginationFooter`: the fields `usePagination` hands back,
 * so a host-drawn pager is `<PaginationFooter v-bind="pagination" />`.
 *
 * @public
 */
export interface PaginationFooterProps {
  /** Whether the linked table has mounted; the footer draws either way. */
  readonly ready?: boolean;
  /** 1-based current page. */
  readonly page: number;
  /** Pages in the whole matching set. */
  readonly totalPages: number;
  /** Rows per page. */
  readonly limit: number;
  /** The table's own page size, kept in the size list after another is picked. */
  readonly defaultLimit?: number;
  /** The page sizes to offer; the standard ones with `limit` and `defaultLimit` when omitted. */
  readonly pageSizeOptions?: readonly number[];
  /** Rows in the whole matching set; omitted when the source cannot count, which hides the range. */
  readonly total?: number;
  /** 1-based index of the first row on this page. */
  readonly fromIndex: number;
  /** 1-based index of the last row on this page. */
  readonly toIndex: number;
  /** Moves to a page. */
  readonly onPageChange: (page: number) => void;
  /** Changes the page size. */
  readonly onLimitChange: (limit: number) => void;
  /** The table's labels; the built-in strings when omitted. */
  readonly labels?: TableLabels;
  /** Class names for the footer's parts. */
  readonly classNames?: DataTableClassNames;
}

const ROW_STYLE = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "0.5rem",
  minWidth: 0,
} as const;

/**
 * Draw the paged footer with a kit's controls.
 *
 * @param props - The paging and the labels.
 * @param controls - The kit's select and button.
 * @returns The footer.
 *
 * @public
 */
export function renderPaginationFooter(
  props: PaginationFooterProps & { readonly labels: Required<TableLabels> },
  controls: PaginationFooterControls
): VNode {
  const names = props.classNames ?? NO_CLASS_NAMES;
  const { labels } = props;
  const pages = Math.max(props.totalPages, 1);
  const page = Math.min(Math.max(props.page, 1), pages);
  const sizes =
    props.pageSizeOptions ??
    standardPageSizes(
      props.defaultLimit === undefined
        ? [props.limit]
        : [props.limit, props.defaultLimit]
    );
  const button = (attrs: Attrs, child: VNodeChild) =>
    controls.Button({ attrs, content: child });
  return h("div", { "data-adapttable-part": "footer", class: names.footer }, [
    h("div", { style: ROW_STYLE }, [
      h("span", { style: { whiteSpace: "nowrap" } }, labels.rowsPerPage),
      controls.Select({
        attrs: {
          "aria-label": labels.rowsPerPage,
          "data-adapttable-part": "rows-per-page",
          class: names.rowsPerPage,
        },
        label: labels.rowsPerPage,
        value: String(props.limit),
        options: sizes.map((size) => ({
          value: String(size),
          label: String(size),
        })),
        onChange: (value) => props.onLimitChange(Number(value)),
      }),
    ]),
    props.total === undefined
      ? null
      : h(
          "span",
          labels.showing({
            from: props.fromIndex,
            to: props.toIndex,
            total: props.total,
          })
        ),
    h(
      "div",
      {
        "data-adapttable-part": "pager",
        class: names.pager,
        style: ROW_STYLE,
      },
      [
        h("span", labels.pageOf({ page, total: pages })),
        button(
          {
            type: "button",
            "aria-label": labels.previousPage,
            disabled: page <= 1,
            "data-adapttable-part": "page-prev",
            class: names.pagePrev,
            onClick: () => props.onPageChange(page - 1),
          },
          labels.previousPage
        ),
        ...paginationSlots(page, pages).map(({ item, key }) =>
          item === "ellipsis"
            ? h(
                "span",
                {
                  key,
                  "aria-hidden": "true",
                  "data-adapttable-part": "page-ellipsis",
                  class: names.pageEllipsis,
                },
                "…"
              )
            : h(Fragment, { key }, [
                button(
                  {
                    type: "button",
                    "aria-label": labels.goToPage(item),
                    "aria-current": item === page ? "page" : undefined,
                    "data-adapttable-part": "page-number",
                    class: names.pageNumber,
                    onClick: () => props.onPageChange(item),
                  },
                  item
                ),
              ])
        ),
        button(
          {
            type: "button",
            "aria-label": labels.nextPage,
            disabled: page >= pages,
            "data-adapttable-part": "page-next",
            class: names.pageNext,
            onClick: () => props.onPageChange(page + 1),
          },
          labels.nextPage
        ),
      ]
    ),
  ]);
}

/**
 * A kit's public pager component, from the controls its table draws with.
 *
 * @param controls - The kit's select and button.
 * @returns The `PaginationFooter` component.
 *
 * @public
 */
export function createPaginationFooter(controls: PaginationFooterControls) {
  return defineComponent(
    (props: PaginationFooterProps) => () =>
      renderPaginationFooter(
        { ...props, labels: resolveTableLabels(props.labels) },
        controls
      ),
    {
      name: "PaginationFooter",
      props: [
        "ready",
        "defaultLimit",
        "page",
        "totalPages",
        "limit",
        "pageSizeOptions",
        "total",
        "fromIndex",
        "toIndex",
        "onPageChange",
        "onLimitChange",
        "labels",
        "classNames",
      ],
    }
  );
}
