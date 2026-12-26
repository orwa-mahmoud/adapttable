import type {
  Attrs,
  DesktopTableModel,
  TableHeaderModel,
} from "@adapttable/vue";
import {
  type DataTableClassNames,
  mergeVueAttrs,
  railCellAttrs,
  renderContent,
  renderHeader,
  selectionCheckboxControl,
  type TableChromeSlots,
  tableHeaderRows,
} from "@adapttable/vue/adapter";
import {
  Comment,
  Fragment,
  h,
  isVNode,
  Text,
  type VNode,
  type VNodeChild,
} from "vue";

import { requiredControl } from "./requiredControl";

function hasContent(value: VNodeChild): boolean {
  if (value == null || typeof value === "boolean") return false;
  if (Array.isArray(value)) return value.some(hasContent);
  if (!isVNode(value)) return String(value).trim().length > 0;
  if (value.type === Comment) return false;
  if (value.type !== Fragment && value.type !== Text) return true;
  const children = value.children;
  return Array.isArray(children)
    ? children.some(hasContent)
    : typeof children === "string" && children.trim().length > 0;
}

export function vuetifyColumnSpacer<TRow>(
  model: DesktopTableModel<TRow>,
  tag: "th" | "td",
  side: "start" | "end",
  rowspan = 1
): VNodeChild {
  if (!model.columnSpacers) return null;
  const width = `${model.columnSpacers[side]}px`;
  return h(tag, {
    "aria-hidden": "true",
    rowspan,
    "data-adapttable-part": `column-spacer-${side}`,
    style: { width, minWidth: width, padding: 0, border: 0 },
  });
}

/** Headers consume the already resolved header plan and sort controls. */
export function vuetifyHeaderRows<TRow>(
  model: DesktopTableModel<TRow>,
  controls: TableChromeSlots<TRow>,
  names: DataTableClassNames
): VNode[] {
  function leafHeader(leaf: TableHeaderModel<TRow>, extra: Attrs = {}): VNode {
    const rendered = renderHeader(leaf.context, controls.header);
    const sortContent = [
      rendered,
      leaf.context.sortIndex === undefined
        ? null
        : h(
            "span",
            { "data-adapttable-part": "sort-index", class: names.sortIndex },
            String(leaf.context.sortIndex)
          ),
    ];
    const title =
      leaf.sortAttrs && !leaf.column.headerCell && !controls.header
        ? controls.SortButton({
            attrs: mergeVueAttrs(leaf.sortAttrs, {
              class: names.sortButton,
              "data-adapttable-part": "sort-button",
            }),
            context: leaf.context,
            content: sortContent,
          })
        : rendered;
    const actions = leaf.column.headerActions
      ? renderContent(leaf.column.headerActions, leaf.context)
      : controls.headerActions?.(leaf.context);
    return h(
      "th",
      {
        ...mergeVueAttrs(leaf.attrs, {
          class: names.th,
          "data-adapttable-part": "header-cell",
        }),
        ...extra,
        key: leaf.key,
      },
      [
        leaf.rename ? leaf.rename(title, { ...names }) : title,
        leaf.selection?.(names.columnSelect),
        leaf.filter?.(names.filterHeaderTrigger),
        hasContent(actions)
          ? h(
              "span",
              {
                "data-adapttable-part": "header-actions",
                class: names.headerActions,
              },
              [actions]
            )
          : null,
        leaf.resizeAttrs
          ? requiredControl(
              controls.ResizeHandle,
              "ResizeHandle"
            )({
              attrs: mergeVueAttrs(leaf.resizeAttrs, {
                class: names.resizeHandle,
                "data-adapttable-part": "resize-handle",
              }),
            })
          : null,
      ]
    );
  }
  function leading(rowspan: number): VNodeChild[] {
    return [
      model.expandLabel
        ? h(
            "th",
            railCellAttrs(model, "expand", true, {
              scope: "col",
              rowspan,
              "aria-label": model.expandLabel,
              "data-adapttable-part": "expand-header",
              class: [names.th, names.expandHeader],
            })
          )
        : null,
      model.reorderLabel
        ? h(
            "th",
            railCellAttrs(model, "reorder", true, {
              scope: "col",
              rowspan,
              "data-adapttable-part": "reorder-header",
              class: [names.th, names.reorderHeader],
            })
          )
        : null,
      model.headerCheckboxAttrs
        ? h(
            "th",
            railCellAttrs(model, "selection", true, {
              scope: "col",
              rowspan,
              "data-adapttable-part": "selection-header",
              class: names.selectionHeader,
            }),
            [
              controls.SelectionCheckbox({
                ...selectionCheckboxControl(model.headerCheckboxAttrs),
                attrs: mergeVueAttrs(model.headerCheckboxAttrs, {
                  "data-adapttable-part": "checkbox",
                  class: names.selectionCheckbox,
                }),
                header: true,
              }),
            ]
          )
        : null,
      vuetifyColumnSpacer(model, "th", "start", rowspan),
    ];
  }
  function trailing(rowspan: number): VNodeChild[] {
    return [
      vuetifyColumnSpacer(model, "th", "end", rowspan),
      model.actionsLabel
        ? h(
            "th",
            railCellAttrs(model, "actions", true, {
              scope: "col",
              role: "columnheader",
              rowspan,
              "data-adapttable-part": "actions-header",
              class: names.actionsHeader,
            }),
            model.actionsLabel
          )
        : null,
    ];
  }
  const leaves = new Map(model.headers.map((header) => [header.key, header]));
  return tableHeaderRows({
    model,
    classNames: names,
    leading,
    trailing,
    column: (key, extra) => {
      const leaf = leaves.get(key);
      return leaf ? leafHeader(leaf, extra) : null;
    },
    draw: (tag, attrs, content) => h(tag, attrs, content()),
  });
}
