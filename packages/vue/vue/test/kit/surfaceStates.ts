import { createMemoryAdapter } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type BulkAction, useServerData } from "@adapttable/vue";
import {
  type bulkActions,
  type cards,
  type filters,
  type rowActions,
  type selection,
  urlState,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { defineComponent, h } from "vue";

import {
  boxIn,
  descriptionOf,
  find,
  isChecked,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared surface-state suite drives it. */
export interface VueSurfaceStatesKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's filters factory. */
  readonly filters: typeof filters;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
  /** The kit's bulk-actions factory. */
  readonly bulkActions: typeof bulkActions;
  /** The kit's row-actions factory. */
  readonly rowActions: typeof rowActions;
}

interface Row {
  id: string;
  name: string;
}

const NAMES = ["Ada", "Edsger", "Grace"];
const ROWS: readonly Row[] = NAMES.map((name) => ({ id: name, name }));
const COLUMNS = [{ key: "name", header: "Name", sortable: true }];

const rowIds = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>("[data-row-id]")].map(
    (row) => row.dataset.rowId
  );
const rowBox = (root: ParentNode, id: string) =>
  boxIn(root.querySelector(`[data-row-id="${id}"]`));

/**
 * The shared surface-state suite: what a kit draws when rows fail to load,
 * nothing matches, more rows wait or an action cannot run, and what its
 * controls do there.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function surfaceStateTests(
  kit: VueSurfaceStatesKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(props: Readonly<Record<string, unknown>> = {}) {
      const table = await mountTable(kit, {
        data: ROWS,
        columns: COLUMNS,
        ...props,
      });
      cleanup.push(table.unmount);
      return table;
    }
    const bulk = (actions: BulkAction[]) => ({
      features: [kit.selection(), kit.bulkActions(actions)],
    });

    it("says a load failed and asks again when the reader retries", async () => {
      const refetch = vi.fn();
      const { root, change } = await mount({
        error: new Error("offline"),
        refetch,
      });
      expect(find(root, part("error")).getAttribute("role")).toBe("alert");
      expect(rowIds(root)).toEqual([]);
      find(root, part("retry-button")).click();
      expect(refetch).toHaveBeenCalledOnce();
      await change({ isFetching: true });
      expect(find<HTMLButtonElement>(root, part("retry-button")).disabled).toBe(
        true
      );
      await change({ error: undefined, isFetching: false });
      expect(root.querySelector(part("error"))).toBeNull();
      expect(rowIds(root)).toEqual(NAMES);
    });

    it("shows what the server said about a load that failed", async () => {
      const { root, change } = await mount({ error: new Error("offline 503") });
      const state = () => find(root, part("error"));
      expect(find(state(), "small").textContent).toBe("offline 503");
      await change({ error: new Error("") });
      expect(state().querySelector("small")).toBeNull();
    });

    it("offers no retry when the source cannot load again", async () => {
      const { root } = await mount({ error: new Error("offline") });
      expect(root.querySelector(part("error"))).not.toBeNull();
      expect(root.querySelector(part("retry-button"))).toBeNull();
    });

    it("offers to clear the filters when nothing matched, and brings the rows back", async () => {
      const urlAdapter = createMemoryAdapter("f_name=zzz");
      const { root, change } = await mount({
        features: [
          urlState({ adapter: urlAdapter }),
          kit.filters([{ key: "name", type: "text", label: "Name" }]),
        ],
      });
      expect(find(root, part("empty")).getAttribute("role") ?? "status").toBe(
        "status"
      );
      expect(rowIds(root)).toEqual([]);
      find(root, part("empty-clear")).click();
      await settle();
      expect(rowIds(root)).toEqual(NAMES);
      expect(urlAdapter.getSearch()).not.toContain("f_name");
      await change({ data: [] });
      expect(root.querySelector(part("empty"))).not.toBeNull();
      expect(root.querySelector(part("empty-clear"))).toBeNull();
    });

    it("loads more rows from the button until none are left", async () => {
      const { root } = await mount({
        paginationMode: "infinite",
        defaults: { limit: 2 },
      });
      expect(rowIds(root)).toEqual(NAMES.slice(0, 2));
      find(root, part("load-more-button")).click();
      await settle();
      expect(rowIds(root)).toEqual(NAMES);
      expect(root.querySelector(part("load-more-button"))).toBeNull();
    });

    it("turns the phone's sort around", async () => {
      const urlAdapter = createMemoryAdapter("sortBy=name&sortDir=asc");
      const { root } = await mount({
        features: [urlState({ adapter: urlAdapter }), kit.cards()],
        forceMobile: true,
      });
      expect(rowIds(root)).toEqual(NAMES);
      find(root, part("sort-direction")).click();
      await settle();
      expect(rowIds(root)).toEqual([...NAMES].reverse());
      // An address in the older form opens sorted; the change writes the list.
      const params = new URLSearchParams(urlAdapter.getSearch());
      expect(params.get("sort")).toBe("name:desc");
      expect(params.has("sortBy")).toBe(false);
    });

    it("says why a bulk action failed and keeps the rows selected for another try", async () => {
      const onClick = vi
        .fn<() => Promise<void>>()
        .mockRejectedValueOnce(new Error("No rights"))
        .mockResolvedValueOnce();
      const { root } = await mount(
        bulk([{ key: "archive", label: "Archive", onClick }])
      );
      rowBox(root, "Ada").click();
      await settle();
      find(root, part("bulk-button")).click();
      await settle();
      const alert = find(root, part("bulk-error"));
      expect(alert.getAttribute("role")).toBe("alert");
      expect(alert.textContent).toContain("No rights");
      expect(isChecked(rowBox(root, "Ada"))).toBe(true);
      find(root, part("bulk-button")).click();
      await settle();
      expect(onClick).toHaveBeenCalledTimes(2);
      expect(root.querySelector(part("bulk-bar"))).toBeNull();
    });

    it("extends a full page to every matching row", async () => {
      const onClick = vi.fn();
      const { root } = await mount({
        defaults: { limit: 2 },
        ...bulk([{ key: "archive", label: "Archive", onClick }]),
      });
      boxIn(root.querySelector("thead")).click();
      await settle();
      find(root, part("select-all-button")).click();
      await settle();
      expect(find(root, part("bulk-bar")).textContent).toContain(
        `${ROWS.length} selected`
      );
      find(root, part("bulk-button")).click();
      await settle();
      expect(onClick).toHaveBeenCalledOnce();
      expect(onClick.mock.calls[0]?.[1]).toMatchObject({
        allMatching: true,
        total: ROWS.length,
      });
    });

    for (const mobile of [false, true])
      it(`keeps the ${mobile ? "cards" : "rows"} an infinite list has loaded when the next page fails`, async () => {
        const refetch = vi.fn();
        /** The kit's table over a server list whose last request failed. */
        const List = defineComponent({
          inheritAttrs: false,
          setup: (_props, { attrs, slots }) => {
            const source = useServerData<Row>({
              rows: ROWS,
              total: 9,
              paginationMode: "infinite",
              error: new Error("offline"),
              onQueryChange: refetch,
              urlSync: false,
            });
            return () =>
              h(kit.DataTable, { ...attrs, source: source.value }, slots);
          },
        });
        const failed = async (slots = {}) => {
          const table = await mountTable(
            { ...kit, DataTable: List },
            { columns: COLUMNS, forceMobile: mobile, features: [kit.cards()] },
            slots
          );
          cleanup.push(table.unmount);
          return table.root;
        };
        const root = await failed();
        expect(rowIds(root)).toEqual(NAMES);
        const error = find(root, part("error"));
        const last = find(root, `[data-row-id="${NAMES.at(-1)!}"]`);
        expect(
          last.compareDocumentPosition(error) & Node.DOCUMENT_POSITION_FOLLOWING
        ).not.toBe(0);
        refetch.mockClear();
        const retry = find(root, part("retry-button"));
        (retry.querySelector("button") ?? retry).click();
        await settle();
        expect(refetch).toHaveBeenCalledOnce();

        const own = await failed({ error: () => h("p", "Our own words") });
        expect(rowIds(own)).toEqual(NAMES);
        expect(own.textContent).toContain("Our own words");
      });

    it("says on a blocked bulk button why it cannot run", async () => {
      const onClick = vi.fn();
      const { root } = await mount(
        bulk([
          {
            key: "rename",
            label: "Rename",
            onClick,
            disabledReason: (ids) =>
              ids.length > 1 ? "Pick one row" : undefined,
          },
        ])
      );
      const button = () =>
        find<HTMLButtonElement>(root, `button${part("bulk-button")}`);
      rowBox(root, "Ada").click();
      await settle();
      expect(button().disabled).toBe(false);
      expect(descriptionOf(button())).toBe("");
      rowBox(root, "Grace").click();
      await settle();
      expect(button().disabled).toBe(true);
      expect(descriptionOf(button())).toBe("Pick one row");
      button().click();
      expect(onClick).not.toHaveBeenCalled();
    });

    for (const mobile of [false, true])
      it(`says on a ${mobile ? "card" : "row"}'s blocked button why it cannot run`, async () => {
        const onClick = vi.fn();
        const { root } = await mount({
          forceMobile: mobile,
          features: [
            kit.cards(),
            kit.rowActions<Row>([
              {
                key: "archive",
                label: "Archive",
                onClick,
                disabledReason: (row) =>
                  row.id === "Ada" ? "Still in use" : undefined,
              },
            ]),
          ],
        });
        const [blocked, open] = root.querySelectorAll<HTMLButtonElement>(
          `button${part("action-button")}`
        );
        if (!blocked || !open) throw new Error("The kit drew no action");
        expect(blocked.disabled).toBe(true);
        expect(descriptionOf(blocked)).toBe("Still in use");
        expect(descriptionOf(open)).not.toContain("Still in use");
        blocked.click();
        expect(onClick).not.toHaveBeenCalled();
      });
  });
}
