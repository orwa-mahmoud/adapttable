import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { filters, headerFilters } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import {
  type App,
  createApp,
  defineComponent,
  h,
  KeepAlive,
  shallowRef,
} from "vue";

import { find, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared put-away suite drives it. */
export interface VuePanelsKit extends VueKitTable {
  /** The kit's filters factory. */
  readonly filters: typeof filters;
  /** The kit's header filters factory. */
  readonly headerFilters: typeof headerFilters;
}

interface Row {
  id: string;
  name: string;
}
const ROWS: readonly Row[] = [{ id: "ada", name: "Ada" }];
const COLUMNS = [{ key: "name", filter: "text" as const }];

/** Whether the reader still sees an open panel of this part. */
function seen(name: string): boolean {
  return [...document.querySelectorAll<HTMLElement>(part(name))].some(
    (panel) => {
      for (
        let element: HTMLElement | null = panel;
        element;
        element = element.parentElement
      )
        if (element.hidden || element.style.display === "none") return false;
      return true;
    }
  );
}

/**
 * A filter panel stands over the page, outside its table in most kits. When
 * `KeepAlive` puts the table's page away, the panel goes with it.
 *
 * @param kit - The kit's table and filter features.
 * @returns The tests, in order.
 */
export function panelsPutAwayTests(
  kit: VuePanelsKit
): readonly ConformanceTest[] {
  const cases = [
    {
      name: "filters popover",
      trigger: "filters-button",
      panel: "filters-popover",
      features: () => [kit.filters<Row>()],
    },
    {
      name: "filters drawer",
      trigger: "filters-button",
      panel: "filters-panel",
      features: () => [kit.filters<Row>([], { mode: "drawer" })],
    },
    {
      name: "header filter",
      trigger: "filter-header-trigger",
      panel: "filter-header-cell",
      features: () => [kit.filters<Row>(), kit.headerFilters()],
    },
  ];
  return collectConformanceTests(({ it, afterEach }) => {
    let app: App | undefined;
    afterEach(async () => {
      app?.unmount();
      await settle();
      document.body.replaceChildren();
      document.body.removeAttribute("style");
    });
    for (const { name, trigger, panel, features } of cases)
      it(`takes an open ${name} away with its page`, async () => {
        const shown = shallowRef(true);
        const composed = features();
        const Page = defineComponent(
          () => () =>
            h(kit.DataTable, {
              data: ROWS,
              columns: COLUMNS,
              rowKey: (row: Row) => row.id,
              features: composed,
            })
        );
        const root = document.createElement("div");
        document.body.append(root);
        app = createApp({
          render: () =>
            h(KeepAlive, null, () => (shown.value ? h(Page) : null)),
        });
        kit.install?.(app);
        app.mount(root);
        await settle();

        const button = find(root, part(trigger));
        button.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        button.click();
        await vi.waitFor(() => expect(seen(panel)).toBe(true));

        shown.value = false;
        await settle();
        await vi.waitFor(() => expect(seen(panel)).toBe(false));
      });
  });
}
