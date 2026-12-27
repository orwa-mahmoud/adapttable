import { createMemoryAdapter } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  type cards,
  type cellNavigation,
  type columnSelectionCheckbox,
  type editHistory,
  type editing,
  type filters,
  type findInTable,
  type grouping,
  type groupingPanel,
  type headerFilters,
  type resizableColumns,
  type rowActions,
  type rowDetail,
  type rowPinning,
  type selection,
  type sidePanel,
  type undoRedoButtons,
  urlState,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type App, createSSRApp, h } from "vue";
import { renderToString, type SSRContext } from "vue/server-renderer";

import { find, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared hydration suite drives it. */
export interface VueHydrationKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  readonly cellNavigation: typeof cellNavigation;
  readonly columnSelectionCheckbox: typeof columnSelectionCheckbox;
  readonly editHistory: typeof editHistory;
  readonly editing: typeof editing;
  readonly filters: typeof filters;
  readonly findInTable: typeof findInTable;
  readonly grouping: typeof grouping;
  readonly groupingPanel: typeof groupingPanel;
  readonly headerFilters: typeof headerFilters;
  readonly resizableColumns: typeof resizableColumns;
  readonly rowActions: typeof rowActions;
  readonly rowDetail: typeof rowDetail;
  readonly rowPinning: typeof rowPinning;
  readonly selection: typeof selection;
  readonly sidePanel: typeof sidePanel;
  readonly undoRedoButtons: typeof undoRedoButtons;
}

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: readonly Row[] = [
  { id: "a", name: "Ada", team: "Core" },
  { id: "b", name: "Bea", team: "Core" },
];
const COLUMNS = [
  { key: "name", header: "Name", sortable: true },
  { key: "team", header: "Team", sortable: true },
];

/** Puts a server's page on this one, what it teleported included. */
async function serve(app: App): Promise<{
  readonly root: HTMLElement;
  readonly remove: () => void;
}> {
  const context: SSRContext = {};
  const root = document.createElement("div");
  root.innerHTML = await renderToString(app, context);
  const placed: ChildNode[] = [root];
  for (const [target, markup] of Object.entries(context.teleports ?? {})) {
    const host = document.createElement("template");
    host.innerHTML =
      target === "body"
        ? markup
        : `<div id="${target.replace("#", "")}">${markup}</div>`;
    placed.push(...host.content.childNodes);
  }
  document.body.append(...placed);
  return {
    root,
    remove() {
      for (const node of placed) node.remove();
    },
  };
}

/**
 * The shared hydration suite: the page a server drew is the page the browser
 * draws first, sorted header, filters, selection and cards included.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function hydrationTests(
  kit: VueHydrationKit
): readonly ConformanceTest[] {
  const cases = {
    "a sorted table with header filters, selection and row details": {
      forceMobile: false,
      features: () => [
        kit.selection(),
        kit.filters<Row>([{ key: "team", type: "text" }]),
        kit.headerFilters(),
        kit.rowDetail<Row>((row) => h("p", row.name)),
      ],
      drawn: "sort-button",
    },
    "a grouped list of cards": {
      forceMobile: true,
      features: () => [kit.cards(), kit.selection(), kit.grouping<Row>("team")],
      drawn: "group-card",
    },
    "the grouping its panel starts with": {
      forceMobile: false,
      features: () => [kit.groupingPanel(["team"])],
      drawn: "group-row",
    },
    "a table with resize handles and column checkboxes": {
      forceMobile: false,
      features: () => [
        kit.resizableColumns(),
        kit.cellNavigation(),
        kit.columnSelectionCheckbox(),
      ],
      drawn: "resize-handle",
    },
    "a table beside its panel, with a pinned row, row actions and undo": {
      forceMobile: false,
      features: () => [
        kit.rowPinning({ pinnedRowIds: { top: ["a"], bottom: [] } }),
        kit.rowActions<Row>([{ key: "open", label: "Open" }], {
          onAddRow: () => undefined,
          onDeleteRow: () => undefined,
        }),
        kit.editing<Row>(() => undefined),
        kit.editHistory(),
        kit.undoRedoButtons(),
        kit.sidePanel({
          panels: ["one", "two"].map((key) => ({
            key,
            label: key,
            content: key,
          })),
          open: "one",
          onOpenChange: () => undefined,
        }),
      ],
      drawn: "pinned-top",
    },
  };
  /** Every part on the page, in order: what a reader sees move. */
  const partsOf = (root: ParentNode) =>
    [
      ...root.querySelectorAll<HTMLElement>(
        '[data-adapttable-part]:not([hidden], [data-adapttable-part="grid-announcer"])'
      ),
    ].map(({ dataset }) =>
      [dataset.adapttablePart, dataset.rowId].join(" ").trim()
    );
  return collectConformanceTests(({ it }) => {
    for (const [name, { forceMobile, features, drawn }] of Object.entries(
      cases
    ))
      it(`takes over ${name} as the server drew it`, async () => {
        const app = () => {
          const value = createSSRApp({
            render: () =>
              h(kit.DataTable, {
                data: ROWS,
                columns: COLUMNS,
                rowKey: (row: Row) => row.id,
                forceMobile,
                features: [
                  urlState({
                    adapter: createMemoryAdapter("?sortBy=name&sortDir=desc"),
                  }),
                  ...features(),
                ],
              }),
          });
          kit.install?.(value);
          return value;
        };
        const { root, remove } = await serve(app());
        const served = find(root, part(drawn));
        const servedParts = partsOf(root);
        const client = app();
        const warnings: string[] = [];
        client.config.warnHandler = (message) => warnings.push(message);
        // Vue reports a page it had to correct on the console, once.
        const error = vi.fn();
        const { error: report } = console;
        console.error = error;
        try {
          client.mount(root);
          await settle();
          expect(warnings).toEqual([]);
          expect(error).not.toHaveBeenCalled();
          expect(find(root, part(drawn))).toBe(served);
          expect(partsOf(root)).toEqual(servedParts);
        } finally {
          console.error = report;
          client.unmount();
          remove();
        }
      });

    it("opens the find bar of a link the server did not know", async () => {
      const app = () => {
        const value = createSSRApp({
          render: () =>
            h(kit.DataTable, {
              data: ROWS,
              columns: COLUMNS,
              rowKey: (row: Row) => row.id,
              forceMobile: false,
              features: [urlState(), kit.findInTable()],
            }),
        });
        kit.install?.(value);
        return value;
      };
      const { root, remove } = await serve(app());
      const before = globalThis.location.href;
      globalThis.history.replaceState(null, "", "?find=Bea");
      const client = app();
      const warnings: string[] = [];
      client.config.warnHandler = (message) => warnings.push(message);
      const error = vi.fn();
      const { error: report } = console;
      console.error = error;
      try {
        client.mount(root);
        await settle();
        expect(warnings).toEqual([]);
        expect(error).not.toHaveBeenCalled();
        expect(find(root, part("find-count")).textContent).toContain("1");
      } finally {
        console.error = report;
        client.unmount();
        remove();
        globalThis.history.replaceState(null, "", before);
      }
    });
  });
}
