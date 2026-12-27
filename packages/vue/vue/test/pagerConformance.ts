/**
 * The pager left out, in every Vue kit: a paged table with `pager: false`
 * draws no pager and keeps paging, and the kit's `PaginationFooter`, bound to
 * `usePagination`, pages it.
 */
import {
  createMemoryAdapter,
  type PaginationMode,
  type UrlStateAdapter,
} from "@adapttable/core";
import type { ConformanceTest } from "@adapttable/core/conformance";
import { urlState } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import {
  type App,
  type Component,
  computed,
  createApp,
  h,
  nextTick,
  type ShallowRef,
  shallowRef,
  type VNode,
} from "vue";

import { useServerData } from "../src";
import {
  type ComposedFeature,
  usePagination,
  useTableLink,
} from "../src/features";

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
function tableProps(
  search: string,
  extra: Readonly<Record<string, unknown>> & {
    readonly features?: readonly ComposedFeature<Row>[];
  }
) {
  return {
    data: ROWS,
    columns: COLUMNS,
    rowKey,
    paginationMode: "paged",
    forceMobile: false,
    ...extra,
    features: [
      urlState({ adapter: createMemoryAdapter(search) }),
      ...(extra.features ?? []),
    ],
  };
}

/** What a served table is told, and what its host hears. */
interface Served {
  readonly own?: PaginationMode;
  readonly table?: PaginationMode;
  readonly urlAdapter?: UrlStateAdapter;
  readonly sent?: number[];
}

/** A table over a server source of 25 rows, ten a page. */
function served(kit: PagerKit, options: Readonly<ShallowRef<Served>>) {
  return () => {
    const page = shallowRef(1);
    const source = useServerData<Row>(() => ({
      rows: rowsOf(page),
      total: ROWS.length,
      urlSync: options.value.urlAdapter !== undefined,
      urlAdapter: options.value.urlAdapter,
      defaults: SERVED_DEFAULTS,
      paginationMode: options.value.own,
      forceMobile: false,
      onQueryChange: (query) => {
        options.value.sent?.push(query.page);
        page.value = query.page;
      },
    }));
    return () =>
      h(kit.DataTable, {
        source: source.value,
        columns: COLUMNS,
        rowKey,
        forceMobile: false,
        paginationMode: options.value.table,
      });
  };
}

const SERVED_DEFAULTS = { limit: 10 };

/** The host's answer to a page, the same array while the page stays. */
function rowsOf(page: Readonly<ShallowRef<number>>): () => readonly Row[] {
  const rows = computed(() =>
    ROWS.slice((page.value - 1) * 10, page.value * 10)
  );
  return () => rows.value;
}

const loadMore = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>("button")].find((button) =>
    /load more/i.test(button.textContent ?? "")
  );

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
          // Next is open in the same draw as the rows.
          expect(
            control(/next page/i).closest(
              "[disabled], [aria-disabled='true'], .disabled"
            )
          ).toBeNull();
          await press(/next page/i);
          // The page follows the source's engine, which may still be loading.
          await vi.waitFor(() => {
            expect(names(view.container)).toEqual(["Bea"]);
          });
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
      name: `${kit.name}: a counted cursor source offers the pages it can open and names them all`,
      async run() {
        const view = mount(kit, () => {
          const source = useServerData<Row>({
            rows: ROWS.slice(0, 5),
            total: 137,
            nextCursor: "t2",
            defaults: { limit: 5 },
            supports: { cursor: true },
            paginationMode: "paged",
            forceMobile: false,
            urlSync: false,
          });
          return () =>
            h(kit.DataTable, {
              source: source.value,
              columns: COLUMNS,
              rowKey,
              forceMobile: false,
            });
        });
        try {
          await settle();
          const footer = tableFooters(view.container)[0];
          expect(footer?.textContent).toContain("Page 1 of 28");
          expect(footer?.textContent).toContain("1–5 of 137");
          const pages = [
            ...(footer?.querySelectorAll('[aria-label^="Go to page"]') ?? []),
          ].map((button) => button.getAttribute("aria-label"));
          expect(pages).toEqual(["Go to page 1", "Go to page 2"]);
        } finally {
          view.unmount();
        }
      },
    },
    {
      name: `${kit.name}: the table's paginationMode reaches a server source`,
      async run() {
        const options = shallowRef<Served>({ table: "infinite" });
        const view = mount(kit, served(kit, options));
        try {
          await settle();
          expect(tableFooters(view.container)).toHaveLength(0);
          await vi.waitFor(() => {
            expect(loadMore(view.container)).toBeDefined();
          });
          loadMore(view.container)?.click();
          await vi.waitFor(() => {
            expect(names(view.container)).toContain("Name 10");
          });
          expect(names(view.container)).toContain("Name 0");

          options.value = { table: "infinite", own: "paged" };
          await settle();
          expect(tableFooters(view.container)).toHaveLength(1);
          expect(loadMore(view.container)).toBeUndefined();
        } finally {
          view.unmount();
        }
      },
    },
    {
      name: `${kit.name}: load-more over a server source starts from the first page`,
      async run() {
        const sent: number[] = [];
        const asked = mount(
          kit,
          served(
            kit,
            shallowRef<Served>({
              table: "infinite",
              urlAdapter: createMemoryAdapter("page=3"),
              sent,
            })
          )
        );
        try {
          await vi.waitFor(() => {
            expect(names(asked.container)[0]).toBe("Name 0");
          });
          expect(sent).toEqual([1]);
        } finally {
          asked.unmount();
        }

        const turning: Served = {
          urlAdapter: createMemoryAdapter("page=3"),
          sent: [],
        };
        const options = shallowRef(turning);
        const view = mount(kit, served(kit, options));
        try {
          await vi.waitFor(() => {
            expect(names(view.container)[0]).toBe("Name 20");
          });
          options.value = { ...turning, table: "infinite" };
          await vi.waitFor(() => {
            expect(names(view.container)[0]).toBe("Name 0");
          });
          expect(turning.sent).toEqual([3, 1]);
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
      name: `${kit.name}: the keyboard stays in the pager at either end`,
      async run() {
        const props = tableProps("limit=10&page=2", {});
        const view = mount(kit, () => () => h(kit.DataTable, props));
        const press = async (label: string) => {
          const button = view.container.querySelector<HTMLElement>(
            `button[aria-label="${label}"]`
          );
          if (!button) throw new Error(`no button named ${label}`);
          button.focus();
          expect(document.activeElement).toBe(button);
          button.click();
          await settle();
          return button;
        };
        const focused = () =>
          document.activeElement?.getAttribute("aria-label");
        try {
          await settle();
          // On the last page "next" is off, so the current page takes the focus.
          expect((await press("Next page")).matches(":disabled")).toBe(true);
          expect(focused()).toBe("Go to page 3");
          // A button that stays on keeps it.
          const previous = await press("Previous page");
          expect(document.activeElement).toBe(previous);
          expect((await press("Previous page")).matches(":disabled")).toBe(
            true
          );
          expect(focused()).toBe("Go to page 1");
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
