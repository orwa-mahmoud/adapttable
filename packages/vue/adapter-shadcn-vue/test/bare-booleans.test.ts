import {
  type FilterTreeBuilderProps,
  resolveLabels,
} from "@adapttable/vue/adapter";
import { expect, it } from "vitest";
import { type Component, createApp, h, nextTick } from "vue";

import { FilterTree } from "../src/filters";

interface Row {
  readonly name: string;
}
const props: FilterTreeBuilderProps<Row> = {
  defs: [{ key: "name", type: "text" }],
  source: { filterTree: undefined, setFilterTree: () => undefined },
  labels: resolveLabels({}),
};

/** Whether the filter builder is open with `attrs` written in a template. */
async function opened(attrs: Readonly<Record<string, unknown>>) {
  const root = document.createElement("div");
  // A template hands a component attributes by name, so its type is plain.
  const tree: Component = FilterTree;
  const app = createApp({ render: () => h(tree, { ...props, ...attrs }) });
  app.mount(root);
  await nextTick();
  const summary = root.querySelector(
    '[data-adapttable-part="filter-tree-summary"]'
  );
  const expanded = summary?.getAttribute("aria-expanded");
  app.unmount();
  return expanded;
}

it("reads a boolean prop written bare in a template as true", async () => {
  expect(await opened({})).toBe("false");
  // `<FilterTree default-expanded />` compiles to an empty string.
  expect(await opened({ "default-expanded": "" })).toBe("true");
  expect(await opened({ "default-expanded": false })).toBe("false");
});
