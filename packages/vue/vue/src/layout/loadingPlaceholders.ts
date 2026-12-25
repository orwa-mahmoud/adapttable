/** The markup of a loading table or its cards, around a kit's own skeleton. */
import { type CSSProperties, h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { SkeletonLoadingProps } from "./skeletonLoading";

/** What a kit draws its loading placeholders with. @public */
export interface LoadingPlaceholderKit {
  /** A placeholder line; `width` is its share of the cell, in percent. */
  readonly line: (attrs: Attrs, width: number) => VNodeChild;
  /** A placeholder card around its lines. */
  readonly card: (attrs: Attrs, lines: () => VNodeChild[]) => VNodeChild;
  /** The style of the list the cards stand in. */
  readonly cardsStyle?: CSSProperties;
  /** A class of the kit's own for the placeholder table. */
  readonly tableClass?: string;
}

/** The first `count` whole numbers, or none for a count that is no number. */
const range = (count: number): readonly number[] =>
  Array.from(
    { length: Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0 },
    (_, index) => index
  );

/**
 * Real table or card placeholders. They are decorative: the table's own
 * announcer speaks the loading state once.
 *
 * @param props - What the placeholders stand in for.
 * @param kit - The kit's own line and card.
 * @returns The placeholders.
 *
 * @public
 */
export function loadingPlaceholders(
  props: SkeletonLoadingProps,
  kit: LoadingPlaceholderKit
): VNodeChild {
  const names = props.classNames;
  const rows = range(props.rows);
  const columns = range(Math.max(1, props.columns));
  const line = (column: number): VNodeChild => {
    const width = column === columns.length - 1 ? 42 : 55;
    return kit.line(
      {
        key: column,
        "data-adapttable-part": "loading-line",
        class: names.loadingLine,
      },
      column === 0 ? 70 : width
    );
  };
  const cells = (
    tag: "th" | "td",
    part: string,
    className: string | undefined
  ): VNodeChild[] =>
    columns.map((column) =>
      h(tag, { key: column, "data-adapttable-part": part, class: className }, [
        line(column),
      ])
    );
  if (props.mobile)
    return h(
      "div",
      {
        "data-adapttable-part": "loading-cards",
        class: names.loadingCards,
        style: kit.cardsStyle,
        "aria-hidden": "true",
      },
      rows.map((row) =>
        kit.card(
          {
            key: row,
            "data-adapttable-part": "loading-card",
            class: names.loadingCard,
          },
          () => columns.slice(0, 4).map(line)
        )
      )
    );
  return h(
    "table",
    {
      "data-adapttable-part": "loading-table",
      class: [kit.tableClass, names.loadingTable],
      style: { width: "100%", tableLayout: "fixed" },
      "aria-hidden": "true",
    },
    [
      props.underHeader
        ? null
        : h("thead", [
            h(
              "tr",
              {
                "data-adapttable-part": "loading-header-row",
                class: names.loadingHeaderRow,
              },
              cells("th", "loading-header-cell", names.loadingHeaderCell)
            ),
          ]),
      h(
        "tbody",
        rows.map((row) =>
          h(
            "tr",
            {
              key: row,
              "data-adapttable-part": "loading-row",
              class: names.loadingRow,
            },
            cells("td", "loading-cell", names.loadingCell)
          )
        )
      ),
    ]
  );
}
