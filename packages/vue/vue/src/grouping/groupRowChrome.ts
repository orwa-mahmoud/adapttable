/** Group structure and aggregate alignment; kits supply every control. */
import { type DisplayValue, treeCardStyle } from "@adapttable/core";
import {
  cellPaintText,
  type ChromeGroupSlot,
  controlName,
  groupIndentStyle,
  groupRowParts,
  resolveMobileLabel,
} from "@adapttable/core/binding";
import {
  groupAggregateEntries,
  groupLeafCount,
  groupRowLayout,
  groupSelectionState,
} from "@adapttable/core/grouping";
import { h, isVNode, type VNodeChild } from "vue";

import { type Attrs, mergeVueAttrs } from "../attrs";
import { type ColumnDef } from "../columnDef";
import { withProps } from "../functionalProps";
import type { GroupRowModel } from "../hierarchy/models";
import {
  type SelectionCheckboxControl,
  selectionCheckboxControl,
} from "../selection/checkboxControl";
/** One total of a group card: the column's name, then its value at the end. */
const AGGREGATE_LINE = {
  display: "flex",
  justifyContent: "space-between",
  gap: "0.75rem",
} as const;

export interface GroupRowChromeProps<TRow> {
  readonly slot: ChromeGroupSlot<TRow> & {
    readonly model?: GroupRowModel<TRow>;
    readonly attrs?: Attrs;
  };
  readonly columnCount: number;
  readonly mobile: boolean;
  readonly classNames?: {
    readonly groupRow?: string;
    readonly groupCell?: string;
    readonly groupCard?: string;
    readonly groupSelect?: string;
    readonly groupFooterRow?: string;
    readonly groupFooterCell?: string;
    readonly groupMoreRow?: string;
    readonly groupMoreCell?: string;
    readonly groupLabel?: string;
    readonly groupToggle?: string;
    readonly groupCount?: string;
    readonly groupAggregate?: string;
    readonly groupMore?: string;
    readonly groupCheckbox?: string;
  };
  readonly slots: {
    readonly Button: (props: {
      readonly attrs: Attrs;
      readonly content: VNodeChild;
      readonly expanded?: boolean;
    }) => VNodeChild;
    readonly Checkbox: (props: SelectionCheckboxControl) => VNodeChild;
  };
}
function groupCaption<TRow>(
  props: GroupRowChromeProps<TRow>,
  model: GroupRowModel<TRow>,
  entry: Exclude<ChromeGroupSlot<TRow>["entry"], { kind: "groupMore" }>,
  callButton: (
    attrs: Attrs,
    content: VNodeChild,
    expanded?: boolean
  ) => VNodeChild
): VNodeChild[] {
  const { slots, classNames: names = {} } = props;
  const caption: VNodeChild[] = [];
  if (entry.kind === "group") {
    const expanded = !entry.collapsed;
    caption.push(
      callButton(
        {
          type: "button",
          class: names.groupToggle,
          "data-adapttable-part": "group-toggle",
          "aria-expanded": expanded,
          "aria-label": controlName(
            expanded ? model.labels.collapseGroup : model.labels.expandGroup,
            entry.label
          ),
          onClick: () => model.onToggle(entry.key),
        },
        null,
        expanded
      )
    );
    // A group whose rows are still on the server has none to select.
    if (model.selection && entry.leafIds.length > 0) {
      if (!slots.Checkbox)
        throw new Error(
          'AdaptTable: required adapter control slot "GroupRow.Checkbox" is missing.'
        );
      const state = groupSelectionState(
        entry.leafIds,
        model.selection.selectedIds
      );
      caption.push(
        slots.Checkbox(
          selectionCheckboxControl({
            type: "checkbox",
            class: [names.groupCheckbox, names.groupSelect],
            "data-adapttable-part": "group-select",
            "aria-label": controlName(model.labels.selectAll, entry.label),
            checked: state === "all",
            indeterminate: state === "some",
            onChange: () => model.selection?.toggleGroupLeaves(entry.leafIds),
          })
        )
      );
    }
    caption.push(
      h(
        "span",
        { "data-adapttable-part": "group-label", class: names.groupLabel },
        entry.label
      ),
      h(
        "span",
        { "data-adapttable-part": "group-count", class: names.groupCount },
        model.labels.groupCount(groupLeafCount(entry))
      )
    );
  } else
    caption.push(
      props.mobile ? null : groupToggleSpacer(),
      h(
        "span",
        { "data-adapttable-part": "group-label", class: names.groupLabel },
        model.labels.groupTotal(entry.label)
      ),
      props.mobile ? null : groupToggleSpacer()
    );
  return caption;
}
function groupToggleSpacer(): VNodeChild {
  return h("span", {
    "data-adapttable-part": "group-toggle-spacer",
    "aria-hidden": "true",
    style: { display: "inline-block", width: "1.5em" },
  });
}
function collapsedGroupAttr<TRow>(
  entry: ChromeGroupSlot<TRow>["entry"]
): string | undefined {
  if (entry.kind !== "group") return undefined;
  return entry.collapsed ? "true" : undefined;
}
/** How deep a group's card stands: the button for more rows, as the heading. */
function cardLevel<TRow>(entry: ChromeGroupSlot<TRow>["entry"]): number {
  return entry.kind === "groupMore" && entry.scope === "rows"
    ? entry.level - 1
    : entry.level;
}
/** Shared desktop/card group chrome, including localized paging and subtotals. @public */
export const GroupRowChrome = /* @__PURE__ */ withProps(
  function GroupRowChrome<TRow>(props: GroupRowChromeProps<TRow>): VNodeChild {
    const { slot, mobile, columnCount, slots, classNames: names = {} } = props;
    const model = slot.model;
    if (!model)
      throw new Error(
        "AdaptTable: grouped rows require the binding's group-row model."
      );
    const { entry } = slot;
    const parts = groupRowParts(entry.kind);
    const { row: rowClass, cell: cellClass } = {
      group: { row: undefined, cell: names.groupCell },
      groupFooter: { row: names.groupFooterRow, cell: names.groupFooterCell },
      groupMore: { row: names.groupMoreRow, cell: names.groupMoreCell },
    }[entry.kind];
    const rowAttrs = mergeVueAttrs(slot.attrs ?? {}, {
      "data-adapttable-part": mobile ? parts.card : parts.row,
      "data-group-key": entry.key,
      "data-collapsed": collapsedGroupAttr(entry),
      "data-stagger": "",
      class: mobile
        ? [names.groupRow, names.groupCard]
        : [names.groupRow, rowClass],
      // A card steps in as a whole, as a tree's does.
      ...(mobile
        ? { role: "listitem", style: treeCardStyle(cardLevel(entry)) }
        : {}),
    });
    const callButton = (
      attrs: Attrs,
      content: VNodeChild,
      expanded?: boolean
    ): VNodeChild => {
      if (!slots.Button)
        throw new Error(
          'AdaptTable: required adapter control slot "GroupRow.Button" is missing.'
        );
      return slots.Button({ attrs, content, expanded });
    };
    const moreRow = (
      entry: Extract<ChromeGroupSlot<TRow>["entry"], { kind: "groupMore" }>
    ) => {
      const label =
        entry.scope === "groups"
          ? model.labels.moreGroups(entry.remaining)
          : model.labels.moreRowsInGroup(entry.remaining);
      const more = callButton(
        {
          type: "button",
          "data-adapttable-part": "group-more",
          class: names.groupMore,
          onClick: () => model.onShowMore(entry),
        },
        label
      );
      return h(mobile ? "div" : "tr", rowAttrs, [
        h(
          mobile ? "div" : "td",
          {
            colspan: mobile ? undefined : columnCount,
            style: mobile ? undefined : groupIndentStyle(entry.level),
            "data-adapttable-part": mobile ? undefined : parts.cell,
            class: mobile ? undefined : cellClass,
          },
          [
            mobile ? null : groupToggleSpacer(),
            h(
              "span",
              { "data-adapttable-part": parts.label, class: names.groupLabel },
              [more]
            ),
            mobile ? null : groupToggleSpacer(),
          ]
        ),
      ]);
    };
    if (entry.kind === "groupMore") return moreRow(entry);
    const layout = groupRowLayout<TRow, ColumnDef<TRow>>(
      model.columns,
      entry.aggregateCells,
      entry.aggregateOps
    );
    const caption = groupCaption(props, model, entry, callButton);
    const aggregate = (key: string, value: DisplayValue | undefined) =>
      h(
        "span",
        {
          key,
          "data-adapttable-part": "group-aggregate",
          class: names.groupAggregate,
          "data-column-key": key,
        },
        [isVNode(value) ? value : cellPaintText(value)]
      );
    if (mobile) {
      const entries = groupAggregateEntries<TRow, ColumnDef<TRow>>(
        model.columns,
        entry.aggregateCells,
        entry.aggregateOps
      );
      return h("div", rowAttrs, [
        h("div", caption),
        ...entries.map((cell) =>
          h("div", { key: cell.column.key, style: AGGREGATE_LINE }, [
            resolveMobileLabel(cell.column),
            aggregate(cell.column.key, cell.node),
          ])
        ),
      ]);
    }
    caption.push(
      ...layout.labelAggregates.map((cell) =>
        aggregate(cell.column.key, cell.node)
      )
    );
    return h("tr", rowAttrs, [
      h(
        "td",
        {
          colspan: layout.labelColumns.length + model.leadingColumns,
          style: groupIndentStyle(entry.level),
          class: cellClass,
          "data-adapttable-part": parts.cell,
        },
        [h("span", null, caption)]
      ),
      ...layout.cells.map((cell) =>
        h(
          "td",
          {
            key: cell.column.key,
            "data-column-key": cell.column.key,
            "data-adapttable-part":
              cell.node === undefined ? undefined : "group-aggregate",
            class: names.groupAggregate,
          },
          [isVNode(cell.node) ? cell.node : cellPaintText(cell.node)]
        )
      ),
      ...(model.trailingColumns
        ? [
            h("td", {
              colspan: model.trailingColumns,
            }),
          ]
        : []),
    ]);
  },
  ["slot", "columnCount", "mobile", "slots", "classNames"]
);
