/**
 * The pager left out, in every Vue kit: a paged table with `pager: false`
 * draws no pager and keeps paging, and the kit's `PaginationFooter`, bound to
 * `usePagination`, pages it.
 */
import { createMemoryAdapter } from "@adapttable/core";
import type { ConformanceTest } from "@adapttable/core/conformance";
import { expect, vi } from "vitest";
import {
  type App,
  type Component,
  createApp,
  h,
  nextTick,
  shallowRef,
  type VNode,
} from "vue";

import { useServerData } from "../src";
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
      name: `${kit.name}: a cursor source with no count pages forward and back`,
      async run() {
        const answers: Record<
          string,
          { rows: readonly Row[]; next: string | null }
        > = {
          first: { rows: [{ id: "1", name: "Ada" }], next: "t2" },
          t2: { rows: [{ id: "2", name: "Bea" }], next: null },
        };
        const sent: (string | undefined)[] = [];
        const view = mount(kit, () => {
          const rows = shallowRef<readonly Row[]>([]);
          const nextCursor = shallowRef<string | null>(null);
          const source = useServerData<Row>({
            rows,
            total: 0,
            nextCursor,
            supports: { cursor: true },
            paginationMode: "paged",
            forceMobile: false,
            urlSync: false,
            onQueryChange: async ({ cursor }) => {
              sent.push(cursor);
              await Promise.resolve();
              const answer = answers[cursor ?? "first"]!;
              rows.value = answer.rows;
              nextCursor.value = answer.next;
            },
          });
          return () =>
            h(kit.DataTable, {
              source: source.value,
              columns: COLUMNS,
              rowKey,
              urlSync: false,
              forceMobile: false,
            });
        });
        const control = (label: RegExp) => {
          const found = [
            ...view.container.querySelectorAll<HTMLElement>("[aria-label]"),
          ].find((node) => label.test(node.getAttribute("aria-label") ?? ""));
          if (!found) throw new Error(`no control named ${String(label)}`);
          return found;
        };
        const press = async (label: RegExp) => {
          control(label).click();
          await settle();
        };
        try {
          await settle();
          expect(names(view.container)).toEqual(["Ada"]);
          expect(tableFooters(view.container)[0]?.textContent).toContain("of");
          // Next opens once the source's engine has recorded the token.
          await vi.waitFor(() => {
            expect(
              control(/next page/i).closest(
                "[disabled], [aria-disabled='true'], .disabled"
              )
            ).toBeNull();
          });
          await press(/next page/i);
          expect(names(view.container)).toEqual(["Bea"]);
          await press(/next page/i);
          expect(sent).toEqual([undefined, "t2"]);
          await press(/previous page/i);
          expect(names(view.container)).toEqual(["Ada"]);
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
