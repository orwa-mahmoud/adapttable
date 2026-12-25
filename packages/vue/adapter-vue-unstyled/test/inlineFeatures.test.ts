import type { TableFeature } from "@adapttable/vue";
import { afterEach, expect, it } from "vitest";
import { createApp, h, nextTick, shallowRef } from "vue";

import { DataTable } from "../src";
import { cards } from "../src/cards";
import { cellNavigation } from "../src/cell-navigation";
import { columnMenu } from "../src/column-menu";
import { editing, rowEditing } from "../src/editing";
import { rowActions } from "../src/row-actions";
import { rowDetail } from "../src/row-detail";
import { rowReorder } from "../src/row-reorder";
import { selection } from "../src/selection";

interface Row {
  id: string;
  name: string;
}

const rows: readonly Row[] = ["a", "b", "c"].map((id) => ({
  id,
  name: `Name ${id}`,
}));
const columns = [{ key: "name", header: "Name", editable: true }];
const rowKey = (row: Row) => row.id;
const save = () => undefined;
const detail = (row: Row) => h("p", row.name);
const actions = [{ key: "open", label: "Open", onClick: save }];

/** Each feature, written as a template writes it: made again on each render. */
const INLINE: Record<string, () => TableFeature<Row>> = {
  selection: () => selection(),
  columnMenu: () => columnMenu(),
  editing: () => editing<Row>(save),
  rowEditing: () => rowEditing<Row>(save),
  rowReorder: () => rowReorder<Row>(save),
  rowActions: () => rowActions<Row>(actions),
  rowDetail: () => rowDetail<Row>(detail),
  cellNavigation: () => cellNavigation(),
};

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

it.each(
  Object.keys(INLINE).flatMap((name) => [
    { name, forceMobile: false },
    { name, features: [cards()], forceMobile: true },
  ])
)(
  "redraws no row when the host renders $name again (cards: $forceMobile)",
  async ({ name, forceMobile }) => {
    const redrawn: string[] = [];
    const label = shallowRef("People");
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp({
      setup: () => () =>
        h(DataTable<Row>, {
          data: rows,
          columns,
          rowKey,
          forceMobile,
          features: [cards(), INLINE[name]!()],
          tableLabel: label.value,
          searchable: false,
          urlSync: false,
        }),
    });
    app.mixin({
      updated(this: {
        $options: { name?: string };
        $props: { row?: { key?: string } };
      }) {
        if (this.$options.name === "AdaptTableRow")
          redrawn.push(this.$props.row?.key ?? "?");
      },
    });
    app.mount(root);
    stops.push(() => {
      app.unmount();
      root.remove();
    });
    await nextTick();
    await nextTick();
    redrawn.length = 0;
    label.value = "Members";
    await nextTick();
    await nextTick();
    expect(root.innerHTML).toContain("Members");
    expect(redrawn).toEqual([]);
  }
);
