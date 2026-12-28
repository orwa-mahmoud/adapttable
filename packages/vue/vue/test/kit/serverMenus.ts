import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  cards,
  columnMenu,
  commandPalette,
  contextMenu,
  filters,
  groupingPanel,
  headerFilters,
  rowActions,
  rowReorder,
  savedViews,
} from "@adapttable/vue/features";
import { expect } from "vitest";
import { type App, type Component, createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";

/** A Vue kit as the shared server suite drives it. */
export interface VueServerKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  readonly cards: typeof cards;
  readonly columnMenu: typeof columnMenu;
  readonly commandPalette: typeof commandPalette;
  readonly contextMenu: typeof contextMenu;
  readonly filters: typeof filters;
  readonly groupingPanel: typeof groupingPanel;
  readonly headerFilters: typeof headerFilters;
  readonly rowActions: typeof rowActions;
  readonly rowReorder: typeof rowReorder;
  readonly savedViews: typeof savedViews;
  /** Adds the library's plugin to a server's app. */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  team: string;
}

const ROWS: Row[] = [
  { id: "a", team: "Core" },
  { id: "b", team: "Core" },
];
const COLUMNS = [{ key: "team", groupable: true }];

/**
 * The shared server suite: every menu and panel of a table is set up where
 * there is no document, element or window to ask.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register, without a DOM.
 */
export function serverMenusTests(
  kit: VueServerKit
): readonly ConformanceTest[] {
  const cases = {
    "a menu of row actions": () => [
      kit.rowActions<Row>([{ key: "open", label: "Open" }]),
    ],
    "grouped rows that move": () => [
      kit.groupingPanel("team"),
      kit.rowReorder<Row>(() => undefined),
    ],
    "the column menu": () => [kit.columnMenu()],
    "a right-click menu": () => [kit.contextMenu<Row>()],
    "a filters panel": () => [
      kit.filters<Row>([
        {
          key: "team",
          type: "select",
          options: [{ value: "Core", label: "Core" }],
        },
      ]),
    ],
    "header filters": () => [
      kit.filters<Row>([{ key: "team", type: "text" }]),
      kit.headerFilters(),
    ],
    "a palette that starts open": () => [
      kit.commandPalette({ button: true, open: true }),
    ],
    "saved views": () => [
      kit.savedViews({ storage: null, storageKey: "server", urlSync: false }),
    ],
  };
  return collectConformanceTests(({ it }) => {
    for (const [name, features] of Object.entries(cases))
      for (const forceMobile of [false, true])
        it(`draws ${name} on a server, ${forceMobile ? "as cards" : "as a table"}`, async () => {
          expect(typeof document).toBe("undefined");
          const app = createSSRApp({
            render: () =>
              h(kit.DataTable, {
                data: ROWS,
                columns: COLUMNS,
                rowKey: (row: Row) => row.id,
                forceMobile,
                rowActionsLayout: "menu",
                features: [kit.cards(), ...features()],
              }),
          });
          kit.install?.(app);
          expect(await renderToString(app)).toContain("Core");
        });
  });
}
