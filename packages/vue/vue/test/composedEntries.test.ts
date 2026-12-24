/**
 * Entries one feature offers because another is composed beside it: the
 * column menu groups, the header's right click opens the filters, and the
 * palette clears what only the AND/OR builder filters.
 */
import { slotRender } from "@adapttable/core/binding";
import { resolveLabels } from "@adapttable/core/locale";
import { afterEach, expect, it } from "vitest";
import { createApp, nextTick } from "vue";

import {
  COMMAND_PALETTE_MODEL,
  CONTEXT_MENU_MODEL,
} from "../src/actions/contracts";
import type { ColumnMenuSlotProps } from "../src/columns/columnMenuContracts";
import { commandPalette } from "../src/command-palette";
import { contextMenu } from "../src/context-menu";
import { columnMenu } from "../src/features/columnMenu";
import { extendFeature, type TableFeature } from "../src/features/tableFeature";
import { filters, filterViewKey } from "../src/filters";
import { groupingPanel } from "../src/specialized/groupingPanel";
import {
  useDataTableShell,
  type UseDataTableShellResult,
} from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly team: string;
}
const labels = resolveLabels({});
const stops: (() => void)[] = [];
afterEach(() => stops.splice(0).forEach((stop) => stop()));

function fill(feature: TableFeature<Row>): TableFeature<Row> {
  return extendFeature(
    feature,
    (feature.requiredSlots ?? []).map((slot) => slotRender(slot, () => null))
  );
}

function mount(features: readonly TableFeature<Row>[]) {
  const host = document.createElement("div");
  host.setAttribute("data-adapttable-part", "root");
  host.innerHTML =
    '<div data-adapttable-part="header-cell" data-column-key="team">Team</div>';
  const point = document.createElement("div");
  document.body.append(host, point);
  let shell: UseDataTableShellResult<Row> | undefined;
  const app = createApp({
    setup() {
      shell = useDataTableShell<Row>({
        data: [{ id: "a", team: "Core" }],
        columns: [
          { key: "team", header: "Team", filter: true, groupable: true },
        ],
        rowKey: (row) => row.id,
        urlSync: false,
        features: features.map(fill),
      });
      shell.setSurface({
        rootElement: () => host,
        scrollElement: () => host,
      });
      return () => null;
    },
  });
  app.mount(point);
  stops.push(() => {
    app.unmount();
    host.remove();
    point.remove();
  });
  if (!shell) throw new Error("Missing shell");
  return { host, shell };
}

it("groups by a column from the column menu", async () => {
  let menu: ColumnMenuSlotProps<unknown> | undefined;
  const feature = columnMenu();
  const { shell } = mount([
    groupingPanel<Row>(),
    {
      ...feature,
      renders: feature.renders?.map((entry) => ({
        ...entry,
        render: (props: never) =>
          entry.render({
            ...(props as object),
            draw: (_key: unknown, model: ColumnMenuSlotProps<unknown>) => {
              menu = model;
              return null;
            },
          } as never),
      })),
    } as TableFeature<Row>,
  ]);
  shell.renderToolbarExtras({});
  expect(menu?.groupingPanel?.groupBy).toEqual([]);
  menu?.groupingPanel?.add("team");
  await nextTick();
  expect(shell.source.value.groupBy).toEqual(["team"]);
});

it("opens the filters from a header's right click", async () => {
  const { host, shell } = mount([
    filters<Row>([{ key: "team", type: "text" }]),
    contextMenu<Row>(),
  ]);
  await nextTick();
  host.firstElementChild?.dispatchEvent(
    new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
  );
  await nextTick();
  const entry = shell.state
    .get(CONTEXT_MENU_MODEL)
    .value?.items.find((item) => item.label === labels.filterColumn);
  entry?.onSelect();
  expect(shell.state.get(filterViewKey<Row>()).value?.open).toBe(true);
});

it("clears a filter of the AND/OR builder from the palette", async () => {
  const { shell } = mount([
    filters<Row>([{ key: "team", type: "text" }], { tree: true }),
    commandPalette(),
  ]);
  const clear = () =>
    shell.state
      .get(COMMAND_PALETTE_MODEL)
      .value?.commands.find((command) => command.key === "clear-filters");
  expect(clear()?.disabled).toBe(true);
  shell.source.value.setFilterTree?.({
    combinator: "and",
    conditions: [{ key: "team", op: "contains", value: "Co" }],
  });
  await nextTick();
  expect(clear()?.disabled).toBe(false);
  clear()?.onSelect();
  await nextTick();
  expect(clear()?.disabled).toBe(true);
});
