/**
 * The pager left out, in every Vue kit: a paged table with `pager: false`
 * draws no pager and keeps paging, and the kit's `PaginationFooter`, bound to
 * `usePagination`, pages it.
 */
import { createMemoryAdapter } from "@adapttable/core";
import type { ConformanceTest } from "@adapttable/core/conformance";
import { expect } from "vitest";
import {
  type App,
  type Component,
  createApp,
  h,
  nextTick,
  type VNode,
} from "vue";

import { usePagination, useTableLink } from "../src/features";

interface Row {
  readonly id: string;
  readonly name: string;
}

const ROWS: readonly Row[] = Array.from({ length: 25 }, (_, i) => ({
  id: String(i),
  name: `Name ${String(i)}`,
}));
const COLUMNS = [{ key: "name", header: "Name" }];

/** What a kit hands the suite. */
export interface PagerKit {
  readonly name: string;
  readonly DataTable: Component;
  readonly PaginationFooter: Component;
  readonly install?: (app: App) => void;
}

function mount(kit: PagerKit, setup: () => () => VNode) {
  const container = document.createElement("div");
  document.body.append(container);
  const app = createApp({ setup });
  kit.install?.(app);
  app.mount(container);
  return {
    container,
    unmount: () => {
      app.unmount();
      container.remove();
    },
  };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 4; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

const names = (root: ParentNode) =>
  [...root.querySelectorAll("tbody tr td")].map((cell) =>
    cell.textContent?.trim()
  );
/** The table's own pager sits in the binding's footer region. */
const tableFooters = (root: ParentNode) =>
  [...root.querySelectorAll('[data-adapttable-part="footer"]')].filter(
    (footer) => footer.closest('[data-testid="host-pager"]') === null
  );

const rowKey = (row: Row) => row.id;

/** A table's props, built once so a host re-render hands the same ones back. */
function tableProps(search: string, extra: Record<string, unknown>) {
  return {
    data: ROWS,
    columns: COLUMNS,
    rowKey,
    paginationMode: "paged",
    forceMobile: false,
    urlAdapter: createMemoryAdapter(search),
    ...extra,
  };
}

/**
 * The suite for one kit.
 *
 * @param kit - The kit's table, pager and provider install.
 * @returns The tests, for the kit's runner to register.
 */
export function pagerConformanceTests(
  kit: PagerKit
): readonly ConformanceTest[] {
  return [
    {
      name: `${kit.name}: the pager left out draws nothing and still pages`,
      async run() {
        const props = tableProps("limit=10&page=2", { pager: false });
        const view = mount(kit, () => () => h(kit.DataTable, props));
        try {
          await settle();
          expect(tableFooters(view.container)).toHaveLength(0);
          expect(names(view.container)[0]).toBe("Name 10");
        } finally {
          view.unmount();
        }
      },
    },
    {
      name: `${kit.name}: the built-in pager draws by default`,
      async run() {
        const props = tableProps("limit=10", {});
        const view = mount(kit, () => () => h(kit.DataTable, props));
        try {
          await settle();
          expect(tableFooters(view.container)).toHaveLength(1);
        } finally {
          view.unmount();
        }
      },
    },
    {
      name: `${kit.name}: the kit's PaginationFooter, bound to usePagination, pages the table`,
      async run() {
        const view = mount(kit, () => {
          const link = useTableLink<Row>();
          const live = usePagination(link);
          const props = tableProps("limit=10", {
            pager: false,
            features: [link.feature],
          });
          return () =>
            h("div", [
              h(kit.DataTable, props),
              h("div", { "data-testid": "host-pager" }, [
                h(kit.PaginationFooter, { ...live }),
              ]),
            ]);
        });
        try {
          await settle();
          expect(tableFooters(view.container)).toHaveLength(0);
          expect(names(view.container)[0]).toBe("Name 0");
          const next = [
            ...view.container.querySelectorAll<HTMLButtonElement>(
              '[data-testid="host-pager"] button'
            ),
          ].find((button) =>
            /next page/i.test(button.getAttribute("aria-label") ?? "")
          );
          expect(next).toBeDefined();
          next?.click();
          await settle();
          expect(names(view.container)[0]).toBe("Name 10");
        } finally {
          view.unmount();
        }
      },
    },
  ];
}
