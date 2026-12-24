import { ACTIVE_FILTER_CHIPS, slotRender } from "@adapttable/core/binding";
import { afterEach, expect, it, vi } from "vitest";
import { createApp, nextTick, shallowRef } from "vue";

import { FILTERS_PANEL } from "../src/features/toolbarEntries";
import { extendFeature } from "../src/features/tableFeature";
import { filters } from "../src/filters";
import {
  type ResolvedTableOptions,
  useDataTableShell,
  type UseDataTableShellResult,
} from "../src/useDataTableShell";

interface Row {
  readonly id: string;
}
const data: readonly Row[] = Array.from({ length: 60 }, (_, index) => ({
  id: String(index),
}));
const stops: (() => void)[] = [];
afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  vi.restoreAllMocks();
});

/** A table whose top edge stands `top` pixels from the viewport's. */
async function mount(
  top: number,
  options: Partial<ResolvedTableOptions<Row>> = {}
) {
  const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {
    /* jsdom does not scroll */
  });
  const root = document.createElement("div");
  root.getBoundingClientRect = () => ({ top }) as DOMRect;
  const current = shallowRef(options);
  let shell: UseDataTableShellResult<Row> | undefined;
  const app = createApp({
    setup() {
      shell = useDataTableShell<Row>(() => ({
        data,
        columns: [{ key: "id", sortable: true }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        ...current.value,
      }));
      shell.setSurface({
        rootElement: () => root,
        scrollElement: () => root,
      });
      return () => null;
    },
  });
  app.mount(document.createElement("div"));
  stops.push(() => {
    app.unmount();
  });
  if (!shell) throw new Error("Missing shell");
  await nextTick();
  return { scrollBy, shell, current };
}

it("scrolls back to the table's top when the reader changes the view", async () => {
  const slots = [
    slotRender(FILTERS_PANEL, () => null),
    slotRender(ACTIVE_FILTER_CHIPS, () => null),
  ];
  const teams = filters<Row>([{ key: "team", type: "text" }]);
  const { scrollBy, shell } = await mount(-500, {
    features: [extendFeature(teams, slots)],
    stickyTop: 40,
    scrollTopGap: 10,
  });
  expect(scrollBy).not.toHaveBeenCalled();
  shell.source.value.setPage(2);
  await nextTick();
  expect(scrollBy).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ top: -550 })
  );
  shell.source.value.setSort("id", "desc");
  await nextTick();
  expect(scrollBy).toHaveBeenCalledTimes(2);
  shell.source.value.setExtra("team", "Core");
  await nextTick();
  expect(scrollBy).toHaveBeenCalledTimes(3);
});

it("stays where it is while the table's top is in view, or when told to", async () => {
  const seen = await mount(120);
  seen.shell.source.value.setPage(2);
  await nextTick();
  expect(seen.scrollBy).not.toHaveBeenCalled();
  const off = await mount(-500, { scrollToTopOnChange: false });
  off.shell.source.value.setPage(2);
  await nextTick();
  expect(off.scrollBy).not.toHaveBeenCalled();
});
