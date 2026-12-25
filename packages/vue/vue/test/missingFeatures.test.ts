import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";

import { cards } from "../src/features/cards";
import type { DataTableProps } from "../src/tableAdapterContracts";
import { surfaceTable } from "./fixtures/surfaceTable";

interface Row {
  id: string;
}

const PROPS: DataTableProps<Row> = {
  data: [{ id: "a" }, { id: "b" }],
  columns: [{ key: "id" }],
  rowKey: (row) => row.id,
  urlSync: false,
};
const cleanup: (() => void)[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup.splice(0).forEach((run) => run());
  vi.restoreAllMocks();
});

async function mount(props: Partial<DataTableProps<Row>>) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(surfaceTable<Row>(() => ({ ...PROPS, ...props })));
  app.mount(root);
  cleanup.push(() => {
    app.unmount();
    root.remove();
  });
  await nextTick();
  const said = warn.mock.calls.map((call: unknown[]) => call.join(" "));
  return { root, said: said.join("\n") };
}

it("keeps the rows in the table on a phone and names cards()", async () => {
  const { root, said } = await mount({ forceMobile: true });
  expect(root.querySelector("table")).not.toBeNull();
  expect(root.querySelector('[data-adapttable-part="cards"]')).toBeNull();
  expect(said).toContain("forceMobile");
  expect(said).toContain("cards()");
  expect(said).toContain("/cards");
});

it("draws the cards and says nothing with cards()", async () => {
  const { root, said } = await mount({
    forceMobile: true,
    features: [cards()],
  });
  expect(root.querySelector('[data-adapttable-part="cards"]')).not.toBeNull();
  expect(said).not.toContain("cards()");
});
