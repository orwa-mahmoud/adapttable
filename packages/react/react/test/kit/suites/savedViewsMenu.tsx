import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  type ColumnDef,
  createMemoryAdapter,
  type SavedView,
  type SavedViewsStore,
} from "@adapttable/react";
import { defaultLabels } from "@adapttable/react/adapter";
import { urlState } from "@adapttable/react/features";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  name: string;
}

const ROWS: readonly Row[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Grace" },
];
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
];

const KEY = "team-views";

/** A browser storage a test can read back. */
function memoryStorage(views: readonly object[] = []) {
  const store = new Map([[KEY, JSON.stringify(views)]]);
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    names: () =>
      (JSON.parse(store.get(KEY) ?? "[]") as { name: string }[]).map(
        (view) => view.name
      ),
  };
}

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
const listed = () =>
  [...document.querySelectorAll('[data-adapttable-part="views-item"]')].map(
    (item) => item.textContent?.trim()
  );
/** The people the table's body lists. */
const names = () =>
  ROWS.map((row) => row.name).filter((name) =>
    [...document.querySelectorAll("tbody")].some((body) =>
      body.textContent?.includes(name)
    )
  );

/**
 * The shared suite for the saved views in the toolbar: a view keeps what the
 * reader filtered, brings it back, and leaves the list for good when deleted,
 * and a change that was not kept is said in the menu.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function savedViewsMenuTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table, render } = kit;
  const { savedViews } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    function mount(
      kept:
        | { storage: ReturnType<typeof memoryStorage> }
        | { store: SavedViewsStore }
    ) {
      const urlAdapter = createMemoryAdapter("");
      render(
        <Table<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}

          forceMobile={false}
          features={[
            urlState({ adapter: urlAdapter }),
            kit.features.search(),
            savedViews({ storageKey: KEY, ...kept }),
          ]}
        />
      );
    }

    const expanded = () => part("views-button")?.getAttribute("aria-expanded");
    async function open(): Promise<HTMLInputElement> {
      fireEvent.click(part("views-button")!);
      return waitFor(() => {
        const field = document.querySelector<HTMLInputElement>(
          `input[aria-label="${defaultLabels.viewName}"], [aria-label="${defaultLabels.viewName}"] input`
        );
        expect(field).not.toBeNull();
        return field!;
      });
    }
    const search = (value: string) => {
      // An open menu may hide the page behind it from assistive technology.
      fireEvent.change(screen.getByRole("searchbox", { hidden: true }), {
        target: { value },
      });
    };

    describe(`saved views in the ${kit.name} toolbar`, () => {
      it("saves what the reader searched for, and brings it back", async () => {
        const storage = memoryStorage();
        mount({ storage });
        search("Ada");
        await waitFor(() => {
          expect(names()).toEqual(["Ada"]);
        });

        const field = await open();
        expect(part("views-save")).toBeDisabled();
        fireEvent.change(field, { target: { value: "  Mine " } });
        fireEvent.click(part("views-save")!);
        await waitFor(() => {
          expect(listed()).toEqual(["Mine"]);
        });
        expect(storage.names()).toEqual(["Mine"]);
        expect(field).toHaveValue("");
        fireEvent.keyDown(field, { key: "Escape", keyCode: 27 });
        await waitFor(() => {
          expect(expanded()).toBe("false");
        });

        search("");
        await waitFor(() => {
          expect(names()).toEqual(["Ada", "Grace"]);
        });

        await open();
        fireEvent.click(part("views-item")!);
        await waitFor(() => {
          expect(names()).toEqual(["Ada"]);
        });
        expect(expanded()).toBe("false");
      });

      it("deletes the view asked for, from the list and from the storage", async () => {
        const storage = memoryStorage([
          { name: "Mine", search: "q=Ada" },
          { name: "Team", search: "q=Grace" },
        ]);
        mount({ storage });
        await open();
        expect(listed()).toEqual(["Mine", "Team"]);

        fireEvent.click(
          screen.getByRole("button", {
            name: `${defaultLabels.deleteView}: Mine`,
          })
        );

        await waitFor(() => {
          expect(listed()).toEqual(["Team"]);
        });
        expect(storage.names()).toEqual(["Team"]);
        expect(expanded()).toBe("true");
      });

      it("keeps a view the app shares as it is", async () => {
        const storage = memoryStorage([
          { name: "Shared", search: "q=Ada", readOnly: true },
        ]);
        mount({ storage });
        const field = await open();
        expect(part("views-delete")).toBeDisabled();
        fireEvent.change(field, { target: { value: "Shared" } });
        expect(part("views-save")).toBeDisabled();
        fireEvent.keyDown(field, { key: "Enter" });
        expect(field).toHaveValue("Shared");
        expect(storage.names()).toEqual(["Shared"]);
      });

      it("says in the reader's words that a change was not kept, until one is", async () => {
        let refuses = true;
        const answer = () =>
          refuses
            ? Promise.reject(new Error("HTTP 507 at /api/views"))
            : Promise.resolve();
        const held: SavedView[] = [{ name: "Team", search: "" }];
        mount({
          store: {
            list: () => Promise.resolve(held),
            save: answer,
            remove: answer,
          },
        });
        const field = await open();
        await waitFor(() => {
          expect(listed()).toEqual(["Team"]);
        });
        expect(part("views-error")).toBeNull();
        const save = (name: string) => {
          fireEvent.change(field, { target: { value: name } });
          fireEvent.click(part("views-save")!);
        };
        const said = async () => {
          await waitFor(() => {
            expect(part("views-error")).toHaveTextContent(
              defaultLabels.savedViewsError
            );
          });
          expect(part("views-error")?.closest('[role="alert"]')).not.toBeNull();
          expect(document.body).not.toHaveTextContent("HTTP 507");
          expect(expanded()).toBe("true");
        };

        save("Mine");
        await said();

        refuses = false;
        save("Kept");
        await waitFor(() => {
          expect(part("views-error")).toBeNull();
        });

        refuses = true;
        fireEvent.click(
          screen.getByRole("button", {
            name: `${defaultLabels.deleteView}: Team`,
          })
        );
        await said();
      });
    });
  });
}
