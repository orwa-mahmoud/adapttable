import { coreSelection } from "@adapttable/core/binding";
import { act, render } from "@testing-library/react";
import { expect, it } from "vitest";

import {
  type KitTable,
  type KitTableProps,
  TableComposition,
} from "../kit/tableComposition";
import type { SelectionState } from "../selection/useSelection";
import { useTableFeatures } from "./featureHost";
import { FeatureProviders } from "./providers";
import { SELECTION_LIVE_RENDER } from "./selection-live";
import { tree } from "./tree";

interface File {
  id: string;
  children?: File[];
}

const FILES: File[] = [
  { id: "src", children: [{ id: "index" }, { id: "lib" }] },
  { id: "readme" },
];

/** The selection the table hands to what draws its rows. */
let shown: SelectionState | undefined;

const KIT: KitTable = {
  Frame: ({ rootProps, rootRef, main }) => (
    <div ref={rootRef} {...rootProps}>
      {main}
    </div>
  ),
  toolbar: () => null,
  body: ({ chrome }) => {
    shown = chrome.table.selection ?? undefined;
    return null;
  },
  skeleton: () => null,
  empty: () => null,
  error: () => null,
  footer: () => null,
};

function Table(incoming: Readonly<KitTableProps<File>>) {
  const props = useTableFeatures(incoming);
  return (
    <FeatureProviders props={props}>
      <TableComposition<File> props={props} kit={KIT} />
    </FeatureProviders>
  );
}

const table = (selectDescendants: boolean) => (
  <Table
    data={FILES}
    columns={[{ key: "id" }]}
    rowKey={(file) => file.id}
    features={[
      tree<File>({
        getChildren: (file) => file.children,
        selectDescendants,
        defaultExpandedIds: ["src"],
      }),
      { ...coreSelection(), renders: [SELECTION_LIVE_RENDER] },
    ]}
  />
);
const picked = () =>
  ["index", "lib", "readme", "src"].filter((id) => shown?.selectedIds.has(id));

it("selects a branch with its parent, and every branch at once", () => {
  render(table(true));
  const { toggle } = shown!;
  act(() => shown!.toggle("src"));
  expect(picked()).toEqual(["index", "lib", "src"]);
  expect(shown!.headerState).toBe("some");
  act(() => shown!.toggle("lib"));
  expect(picked()).toEqual(["index"]);
  expect(shown!.isSelected("src")).toBe(false);
  expect(shown!.isPartlySelected?.("src")).toBe(true);
  act(() => shown!.toggleAll());
  expect(picked()).toEqual(["index", "lib", "readme", "src"]);
  expect(shown!.headerState).toBe("all");
  // Cards hold the action, and draw again when it changes.
  expect(shown!.toggle).toBe(toggle);
});

it("selects a parent alone by default", () => {
  render(table(false));
  act(() => shown!.toggle("src"));
  expect(picked()).toEqual(["src"]);
  expect(shown!.isSelected("lib")).toBe(false);
});
