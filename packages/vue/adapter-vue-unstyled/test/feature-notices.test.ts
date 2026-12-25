import { afterEach, expect, it } from "vitest";
import { createApp, h, nextTick, shallowRef } from "vue";

import { DataTable } from "../src";
import { grouping } from "../src/grouping";
import { rowPinning } from "../src/row-pinning";
import { statusBar } from "../src/status-bar";
import { virtualize } from "../src/virtualize";

interface Row {
  id: string;
  name: string;
  team: string;
}
const rows: readonly Row[] = [
  { id: "a", name: "Ada", team: "Math" },
  { id: "g", name: "Grace", team: "Computing" },
];
const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const release of cleanup.splice(0)) release();
});
async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}
function mount(features: () => readonly unknown[]): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    render: () =>
      h(DataTable<Row>, {
        data: rows,
        columns: [
          { key: "name", header: "Name" },
          { key: "team", header: "Team" },
        ],
        rowKey: (row) => row.id,
        urlSync: false,
        forceMobile: false,
        labels: { noticePinNested: "Pinning is off while rows are grouped" },
        features: features() as never,
      }),
  });
  app.mount(host);
  cleanup.push(() => {
    app.unmount();
    host.remove();
  });
  return host;
}
const kinds = (host: HTMLElement) =>
  host
    .querySelector<HTMLElement>('[data-adapttable-part="root"]')
    ?.getAttribute("data-adapttable-notices") ?? null;
const said = (host: HTMLElement) =>
  [
    ...host.querySelectorAll<HTMLElement>(
      '[data-adapttable-part="status-item"]'
    ),
  ].map((item) => item.textContent);

it("says on the root and in the status strip that pinning is off under grouping, and stops when it is not", async () => {
  const grouped = shallowRef(true);
  const pinning = rowPinning();
  const strip = statusBar();
  const groups = grouping<Row>("team");
  const host = mount(() =>
    grouped.value ? [pinning, groups, strip] : [pinning, strip]
  );
  await settle();
  expect(kinds(host)).toBe("pin-nested");
  expect(said(host)).toContain("Pinning is off while rows are grouped");

  grouped.value = false;
  await settle();
  expect(kinds(host)).toBeNull();
  expect(said(host)).not.toContain("Pinning is off while rows are grouped");
});

it("keeps one feature's notice when another feature's notice goes", async () => {
  const paged = shallowRef(true);
  const pinning = rowPinning();
  const groups = grouping<Row>("team");
  const rowWindow = virtualize();
  const host = mount(() =>
    paged.value ? [rowWindow, pinning, groups] : [pinning, groups]
  );
  await settle();
  expect(kinds(host)?.split(" ").sort()).toEqual([
    "pin-nested",
    "virtualize-paged",
  ]);

  paged.value = false;
  await settle();
  expect(kinds(host)).toBe("pin-nested");
});

it("carries no notice attribute on a table whose features all run", async () => {
  const host = mount(() => [rowPinning(), statusBar()]);
  await settle();
  expect(kinds(host)).toBeNull();
});
