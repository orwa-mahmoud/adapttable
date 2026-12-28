/**
 * A table with a pinned column watches its scroll box and its rails. The same
 * observers stay for as long as the header does: one built again while it
 * reports makes the browser raise a "ResizeObserver loop" error.
 */
import { afterEach, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import type { ColumnDef } from "../src/columnDef";
import { useDataTable } from "../src/headlessDataTable";
import { useFrontendData } from "../src/source/useFrontendData";

interface Row {
  id: string;
  name: string;
  city: string;
}
const data: readonly Row[] = [{ id: "1", name: "Ada", city: "London" }];
const columns: readonly ColumnDef<Row>[] = [
  { key: "name", width: 200 },
  { key: "city", width: 200 },
];
const rowKey = (row: Row): string => row.id;

interface Observed {
  readonly report: () => void;
  readonly parts: string[];
  live: boolean;
}
const observers: Observed[] = [];
const releases: (() => void)[] = [];

afterEach(() => {
  for (const release of releases.splice(0)) release();
  observers.length = 0;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mount() {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly entry: Observed;
      constructor(report: () => void) {
        this.entry = { report, parts: [], live: true };
        observers.push(this.entry);
      }
      observe(target: Element) {
        this.entry.live = true;
        this.entry.parts.push(
          target.getAttribute("data-adapttable-part") ?? ""
        );
      }
      disconnect() {
        this.entry.live = false;
      }
    }
  );
  let boxWidth = 900;
  let railWidth = 80;
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(
    () => boxWidth
  );
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() =>
    DOMRect.fromRect({ width: railWidth, height: 20 })
  );
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({
    setup() {
      const source = useFrontendData({
        data,
        columns,
        getRowId: rowKey,
        urlSync: false,
      });
      const table = useDataTable({
        source,
        columns,
        rowKey,
        defaultColumnLayout: { pinned: { name: "end" } },
      });
      return () =>
        h("div", { "data-adapttable-part": "scroll-box" }, [
          h("table", [
            h("thead", [
              h("tr", table.headerRowAttrs(), [
                ...table.columns.value.map((column) =>
                  h("th", table.headerCellAttrs(column))
                ),
                h("th", {
                  ...table.railAttrs("actions", true),
                  "data-adapttable-part": "actions-header",
                }),
              ]),
            ]),
          ]),
        ]);
    },
  });
  app.mount(root);
  releases.push(() => {
    app.unmount();
    root.remove();
  });
  const report = async (part: string) => {
    for (const observer of observers.filter(
      (entry) => entry.live && entry.parts.includes(part)
    ))
      observer.report();
    await nextTick();
  };
  return {
    header: () =>
      root.querySelector<HTMLElement>('th[data-column-key="name"]')!,
    resizeBox: (width: number) => {
      boxWidth = width;
      return report("scroll-box");
    },
    resizeRail: (width: number) => {
      railWidth = width;
      return report("actions-header");
    },
  };
}

it("keeps its observers while the table is resized, and follows every width", async () => {
  const { header, resizeBox, resizeRail } = mount();
  await nextTick();
  await nextTick();
  const live = () => observers.filter((observer) => observer.live);
  const kept = live();
  expect(new Set(kept.map((observer) => observer.parts[0]))).toEqual(
    new Set(["actions-header", "scroll-box"])
  );
  expect(header().style.insetInlineEnd).toBe("80px");

  await resizeRail(120);
  expect(header().style.insetInlineEnd).toBe("120px");

  // Too narrow for the pinned column beside a scrolling one: the pin stands
  // down, and returns with the room.
  await resizeBox(300);
  expect(header().style.insetInlineEnd).toBe("");
  await resizeBox(800);
  expect(header().style.insetInlineEnd).toBe("120px");

  const now = live();
  expect(now).toHaveLength(kept.length);
  expect(now.every((observer, index) => observer === kept[index])).toBe(true);
});
