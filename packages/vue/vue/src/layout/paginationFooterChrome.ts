/**
 * The paged footer: rows per page, the row range, "page n of m" and the page
 * buttons. The table surface draws it, and each kit's `PaginationFooter` draws
 * the same footer with the same kit controls, fed by props.
 */
import type { TableLabels } from "@adapttable/core";
import { keepPagerFocus, paginationSlots } from "@adapttable/core/binding";
import { Fragment, h, type VNode, type VNodeChild } from "vue";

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
  /** Pages the reader can go to: what the buttons offer. */
  readonly totalPages: number;
  /** Rows per page. */
  readonly limit: number;
  /** The table's own page size, which `pageSizeOptions` already holds. */
  readonly defaultLimit?: number;
  /** The page sizes to offer; none of them leaves the choice out. */
  readonly pageSizeOptions: readonly number[];
  /** Rows in the whole matching set; omitted when the source cannot count, which hides the range. */
  readonly total?: number;
  /** 1-based index of the first row on this page. */
  readonly fromIndex: number;
  /** 1-based index of the last row on this page. */
  readonly toIndex: number;
  /** Moves to a page. */
  readonly onPageChange: (page: number) => void;
  /**
   * Moves by `delta` pages from the page the table is on when the button is
   * pressed, so two presses before a redraw move two pages. Without it,
   * previous and next move from the drawn page.
   */
  readonly onPageStep?: (delta: number) => void;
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

/** What held the focus in a footer as another page was asked for, and when. */
interface Pressed {
  readonly held: Element;
  readonly page: number;
}

/** Each footer's last press, until the page it asked for is drawn. */
const PRESSED = /*#__PURE__*/ new WeakMap<Element, Pressed>();

/** Remember what holds the focus: the draw that follows may turn it off. */
function rememberFocus(page: number): void {
  const held = document.activeElement;
  const footer = held?.closest('[data-adapttable-part="footer"]');
  if (held && footer) PRESSED.set(footer, { held, page });
}

/** Keep the keyboard in the pager when a press turned its own button off. */
function keepFocus(footer: unknown, page: number): void {
  if (!(footer instanceof Element)) return;
  const pressed = PRESSED.get(footer);
  if (!pressed || pressed.page === page) return;
  PRESSED.delete(footer);
  keepPagerFocus(pressed.held);
}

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
  const goTo = (next: number): void => {
    rememberFocus(page);
    props.onPageChange(next);
  };
  const step = (delta: number): void => {
    rememberFocus(page);
    if (props.onPageStep) props.onPageStep(delta);
    else props.onPageChange(page + delta);
  };
  const sizes = props.pageSizeOptions;
  // A cursor source opens the pages it holds a token for, and may still know
  // how many all its rows fill.
  const pagesInAll = Math.max(
    pages,
    Math.ceil((props.total ?? 0) / Math.max(props.limit, 1))
  );
  const button = (attrs: Attrs, child: VNodeChild) =>
    controls.Button({ attrs, content: child });
  const footer = {
    "data-adapttable-part": "footer",
    class: names.footer,
    onVnodeUpdated: ({ el }: VNode) => keepFocus(el, page),
  };
  return h("div", footer, [
    sizes.length === 0
      ? null
      : h("div", { style: ROW_STYLE }, [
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
        h("span", labels.pageOf({ page, total: pagesInAll })),
        button(
          {
            type: "button",
            "aria-label": labels.previousPage,
            disabled: page <= 1,
            "data-adapttable-part": "page-prev",
            class: names.pagePrev,
            onClick: () => step(-1),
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
                    onClick: () => goTo(item),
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
            onClick: () => step(1),
          },
          labels.nextPage
        ),
      ]
    ),
  ]);
}
