import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { expect } from "vitest";
import {
  type App,
  type Component,
  createApp,
  h,
  nextTick,
  shallowRef,
} from "vue";

/** A Vue kit as the shared row-redraw suite drives it. */
export interface VueRowRedrawKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
}

/**
 * The shared row-redraw suite: in every Vue kit a row or a phone card is drawn
 * again for its own change, not for another row's or the host's.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowRedrawTests(
  kit: VueRowRedrawKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ describe, it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mountTable(forceMobile: boolean) {
      const data = shallowRef<readonly Row[]>(
        ["a", "b", "c", "d"].map((id) => ({ id, name: `Name ${id}` }))
      );
      const label = shallowRef("People");
      const rowClass = shallowRef("host-row");
      const redrawn: string[] = [];
      const clicked: string[] = [];
      const root = document.createElement("div");
      document.body.append(root);
      const columns = [{ key: "name" }];
      const rowKey = (row: Row) => row.id;
      const app = createApp({
        setup: () => () =>
          h(kit.DataTable, {
            data: data.value,
            columns,
            rowKey,
            forceMobile,
            tableLabel: label.value,
            // Written inline, as in a template: new objects on each render.
            classNames: { tr: rowClass.value, card: rowClass.value },
            onRowClick: ((heading) => (row: Row) => {
              clicked.push(`${heading} ${row.id}`);
            })(label.value),
            searchable: false,
            urlSync: false,
          }),
      });
      kit.install?.(app);
      app.mixin({
        updated(this: {
          $options: { name?: string };
          $props: { row?: { key?: string } };
        }) {
          if (this.$options.name === "AdaptTableRow")
            redrawn.push(this.$props.row?.key ?? "?");
        },
      });
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await nextTick();
      await nextTick();
      redrawn.length = 0;
      return { clicked, data, label, redrawn, root, rowClass };
    }

    describe("a row is drawn again for its own change only", () => {
      for (const mobile of [false, true]) {
        const surface = mobile ? "card" : "row";
        it(`redraws one ${surface} when one row's data changes`, async () => {
          const { data, redrawn, root } = await mountTable(mobile);
          data.value = data.value.map((row) =>
            row.id === "b" ? { ...row, name: "Edited" } : row
          );
          await nextTick();
          await nextTick();
          expect(root.textContent).toContain("Edited");
          expect([...new Set(redrawn)]).toEqual(["b"]);
        });

        it(`redraws no ${surface} when the host renders again`, async () => {
          const { clicked, label, redrawn, root } = await mountTable(mobile);
          label.value = "Members";
          await nextTick();
          await nextTick();
          expect(root.innerHTML).toContain("Members");
          expect(redrawn).toEqual([]);
          root.querySelector<HTMLElement>('[data-row-id="b"]')?.click();
          expect(clicked).toEqual(["Members b"]);
        });

        it(`redraws every ${surface} when a class name it carries changes`, async () => {
          const { redrawn, root, rowClass } = await mountTable(mobile);
          rowClass.value = "host-row-striped";
          await nextTick();
          await nextTick();
          expect(new Set(redrawn)).toEqual(new Set(["a", "b", "c", "d"]));
          expect(root.querySelectorAll(".host-row-striped")).toHaveLength(
            mobile ? 4 : 5
          );
        });
      }
    });
  });
}
