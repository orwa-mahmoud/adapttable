import { h, type VNodeChild } from "vue";

import type { DataTableClassNames } from "../tableAdapterContracts";

/** The table or the cards a skeleton stands in for. @public */
export interface SkeletonLoadingProps {
  /** Placeholder rows, or cards on a phone. */
  readonly rows: number;
  /** Placeholder cells in a row. */
  readonly columns: number;
  /** Whether cards stand in place of the table. */
  readonly mobile: boolean;
  /** Whether the table's own header stands above, so only rows are drawn. */
  readonly underHeader?: boolean;
  /** The table's class names. */
  readonly classNames: DataTableClassNames;
}

/**
 * Non-interactive skeleton paint for a kit that styles it by class; the shared
 * status region owns the announcement.
 *
 * @param props - What the skeleton stands in for.
 * @param skeletonClass - The kit's class for a placeholder row, cell or card.
 * @param lineClass - The kit's class for a placeholder line.
 * @returns The skeleton.
 *
 * @public
 */
export function skeletonLoading(
  props: SkeletonLoadingProps,
  skeletonClass: string,
  lineClass: string
): VNodeChild {
  const rows = Array.from(
    {
      length: Number.isFinite(props.rows)
        ? Math.max(0, Math.floor(props.rows))
        : 0,
    },
    (_, i) => i
  );
  const columns = Array.from(
    { length: Math.max(1, props.columns) },
    (_, i) => i
  );
  const part = (
    tag: string,
    name: string,
    className: string | undefined,
    children: VNodeChild[],
    key?: number
  ) =>
    h(
      tag,
      {
        key,
        "data-adapttable-part": name,
        class: [skeletonClass, className],
      },
      children
    );
  const line = (key: number) =>
    h("span", {
      key,
      "data-adapttable-part": "loading-line",
      class: [lineClass, props.classNames.loadingLine],
    });
  const names = props.classNames;
  return props.mobile
    ? h(
        "div",
        {
          "data-adapttable-part": "loading-cards",
          "aria-hidden": true,
          class: names.loadingCards,
        },
        rows.map((row) =>
          part(
            "div",
            "loading-card",
            names.loadingCard,
            columns.slice(0, 4).map(line),
            row
          )
        )
      )
    : h(
        "table",
        {
          "data-adapttable-part": "loading-table",
          "aria-hidden": true,
          class: names.loadingTable,
        },
        [
          props.underHeader
            ? null
            : h("thead", [
                part(
                  "tr",
                  "loading-header-row",
                  names.loadingHeaderRow,
                  columns.map((column) =>
                    part(
                      "th",
                      "loading-header-cell",
                      names.loadingHeaderCell,
                      [line(column)],
                      column
                    )
                  )
                ),
              ]),
          h(
            "tbody",
            rows.map((row) =>
              part(
                "tr",
                "loading-row",
                names.loadingRow,
                columns.map((column) =>
                  part(
                    "td",
                    "loading-cell",
                    names.loadingCell,
                    [line(column)],
                    column
                  )
                ),
                row
              )
            )
          ),
        ]
      );
}
